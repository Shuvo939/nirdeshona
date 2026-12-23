import "server-only";
import { and, count, desc, eq, or, sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { forumThreads, forumVotes, userBlocks, userFollows, users } from "@/lib/db/schema";

/** How many follow this person, and how many they follow. */
export async function followCounts(userId: string) {
  const [[a], [b]] = await Promise.all([
    db.select({ n: count() }).from(userFollows).where(eq(userFollows.followingId, userId)),
    db.select({ n: count() }).from(userFollows).where(eq(userFollows.followerId, userId)),
  ]);
  return { followers: a?.n ?? 0, following: b?.n ?? 0 };
}

/** Everyone this person follows (for the feed's "following" tab and ranking). */
export async function followedIds(userId: string): Promise<string[]> {
  const rows = await db.select({ id: userFollows.followingId }).from(userFollows).where(eq(userFollows.followerId, userId)).limit(2000);
  return rows.map((r) => r.id);
}

export async function isFollowingUser(followerId: string, followingId: string) {
  const [r] = await db
    .select({ id: userFollows.followerId })
    .from(userFollows)
    .where(and(eq(userFollows.followerId, followerId), eq(userFollows.followingId, followingId)));
  return !!r;
}

/** Blocked either way: no following. */
async function blockedBetween(a: string, b: string) {
  const [r] = await db
    .select({ id: userBlocks.blockerId })
    .from(userBlocks)
    .where(or(and(eq(userBlocks.blockerId, a), eq(userBlocks.blockedId, b)), and(eq(userBlocks.blockerId, b), eq(userBlocks.blockedId, a))));
  return !!r;
}

export type FollowError = "self" | "missing" | "blocked";

/**
 * Follow or unfollow. A new follow tells the followed person on the bell only (no e-mail: follows
 * can come in bursts). Returns the new state.
 */
export async function toggleFollowUser(
  follower: { id: string; name: string; username?: string | null },
  followingId: string,
): Promise<{ ok: true; following: boolean } | { ok: false; error: FollowError }> {
  if (follower.id === followingId) return { ok: false, error: "self" };
  const gone = await db
    .delete(userFollows)
    .where(and(eq(userFollows.followerId, follower.id), eq(userFollows.followingId, followingId)))
    .returning({ id: userFollows.followingId });
  if (gone.length) return { ok: true, following: false };
  const [target] = await db.select({ id: users.id, banned: users.banned }).from(users).where(eq(users.id, followingId));
  if (!target || target.banned) return { ok: false, error: "missing" };
  if (await blockedBetween(follower.id, followingId)) return { ok: false, error: "blocked" };
  const added = await db.insert(userFollows).values({ followerId: follower.id, followingId }).onConflictDoNothing().returning({ id: userFollows.followingId });
  if (added.length)
    await notify(
      followingId,
      {
        kind: "system",
        title: `${follower.name} আপনাকে অনুসরণ করছেন`,
        href: `/u/${encodeURIComponent(follower.username || follower.id)}`,
        email: { title: `${follower.name} started following you` },
      },
      { email: false },
    );
  return { ok: true, following: true };
}

/** People who liked a visible post or question (newest first, banned members left out). */
export async function threadLikers(threadId: string, limit = 60) {
  return db
    .select({ id: users.id, name: users.name, username: users.username, image: users.image })
    .from(forumVotes)
    .innerJoin(users, eq(users.id, forumVotes.userId))
    .innerJoin(forumThreads, eq(forumThreads.id, forumVotes.targetId))
    .where(and(eq(forumVotes.targetType, "thread"), eq(forumVotes.targetId, threadId), sql`${forumVotes.value} > 0`, eq(users.banned, false), sql`${forumThreads.status} in ('open', 'closed')`))
    .orderBy(desc(forumVotes.createdAt))
    .limit(limit);
}

/**
 * "More people" on a profile, in the viewer's own order: people the viewer's feed learned they read
 * (feed_interests), people their follows follow, the same school or class (as the profile and as the
 * viewer), then other recent ones. Never the profile itself, the viewer, banned members, muted
 * writers or people the viewer already follows.
 */
export async function suggestPeople(forUserId: string, viewerId: string | null, limit = 5) {
  const rows = await db.execute<{ id: string; name: string; username: string | null; image: string | null; institution: string | null; level_bn: string | null; level_en: string | null }>(sql`
    with me as (select institution, level_slug from profiles where user_id = ${forUserId}),
    viewer as (select institution, level_slug from profiles where user_id = ${viewerId ?? ""}),
    learned as (select substr(key, 3) as uid, score from feed_interests where user_id = ${viewerId ?? ""} and key like 'a:%')
    select u.id, u.name, u.username, u.image, p.institution, l.name_bn as level_bn, l.name_en as level_en
    from users u
    left join profiles p on p.user_id = u.id
    left join levels l on l.slug = p.level_slug
    where not u.banned
      and u.id <> ${forUserId} and u.id <> ${viewerId ?? ""}
      and not exists (select 1 from user_follows f where f.follower_id = ${viewerId ?? ""} and f.following_id = u.id)
      and not exists (select 1 from learned m where m.uid = u.id and m.score <= -500)
    order by
      (case when p.institution is not null and p.institution = (select institution from me) then 3 else 0 end
       + case when p.level_slug is not null and p.level_slug = (select level_slug from me) then 2 else 0 end
       + case when p.institution is not null and p.institution = (select institution from viewer) then 2 else 0 end
       + case when p.level_slug is not null and p.level_slug = (select level_slug from viewer) then 1.5 else 0 end
       + least(4, coalesce((select greatest(0, score) from learned m where m.uid = u.id), 0) / 3)
       + least(3, (select count(*) from user_follows a join user_follows b on b.follower_id = a.following_id
                   where a.follower_id = ${viewerId ?? ""} and b.following_id = u.id))) desc,
      u.created_at desc
    limit ${limit}`);
  return rows.map((r) => ({ id: r.id, name: r.name, username: r.username, image: r.image, institution: r.institution, levelBn: r.level_bn, levelEn: r.level_en }));
}

/** Who follows this person ("followers") or whom they follow ("following"), newest first, banned left out. */
export async function followList(userId: string, which: "followers" | "following", limit = 60) {
  const other = which === "followers" ? sql`f.follower_id` : sql`f.following_id`;
  const mine = which === "followers" ? sql`f.following_id` : sql`f.follower_id`;
  // With what a card needs: their class and school, district, how many follow them, and whether they follow back.
  const rows = await db.execute<{ id: string; name: string; username: string | null; image: string | null; institution: string | null; district: string | null; level_bn: string | null; level_en: string | null; followers: number; mutual: boolean; since: string }>(sql`
    select u.id, u.name, u.username, u.image, p.institution, p.district, l.name_bn as level_bn, l.name_en as level_en,
      (select count(*)::int from user_follows x where x.following_id = u.id) as followers,
      exists(select 1 from user_follows y where y.follower_id = u.id and y.following_id = ${userId}) and exists(select 1 from user_follows z where z.follower_id = ${userId} and z.following_id = u.id) as mutual,
      f.created_at as since
    from user_follows f
    join users u on u.id = ${other}
    left join profiles p on p.user_id = u.id
    left join levels l on l.slug = p.level_slug
    where ${mine} = ${userId} and u.banned = false
    order by f.created_at desc
    limit ${limit}
  `);
  return rows.map((r) => ({ id: r.id, name: r.name, username: r.username, image: r.image, institution: r.institution, district: r.district, levelBn: r.level_bn, levelEn: r.level_en, followers: Number(r.followers), mutual: !!r.mutual, since: r.since }));
}
