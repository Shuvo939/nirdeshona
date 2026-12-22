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
