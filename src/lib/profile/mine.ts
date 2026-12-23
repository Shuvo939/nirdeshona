import "server-only";

import { and, asc, count, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { forumThreads, levels, profiles, users } from "@/lib/db/schema";
import { followCounts } from "@/lib/people/follows";
import { listExperiences } from "@/lib/profile/experience";

/** Everything the member's own profile page shows at the top: their profile row, counts and what's still missing. */
export async function myProfileOverview(userId: string) {
  const [[profile], [me], follows, [{ posts }], experiences] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db.select({ username: users.username, image: users.image, name: users.name, createdAt: users.createdAt }).from(users).where(eq(users.id, userId)),
    followCounts(userId).catch(() => ({ followers: 0, following: 0 })),
    db.select({ posts: count() }).from(forumThreads).where(and(eq(forumThreads.authorId, userId), eq(forumThreads.kind, "post"), isNull(forumThreads.deletedAt))),
    listExperiences(userId).catch(() => []),
  ]);
  return { profile: profile ?? null, me: me ?? null, follows, posts, experiences };
}

/** What the profile editor needs: the profile row, username, the level choices and the experience list. */
export async function profileEditData(userId: string) {
  const [[profile], [me], lvls, experiences] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db.select({ username: users.username }).from(users).where(eq(users.id, userId)),
    db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(and(isNull(levels.parentId), eq(levels.hidden, false))).orderBy(asc(levels.sort)),
    listExperiences(userId).catch(() => []),
  ]);
  return { profile: profile ?? null, username: me?.username ?? null, levels: lvls, experiences };
}

/** What Settings → Customise needs: saved preferences and a one-line "what I study". */
export async function customizeData(userId: string) {
  const [row] = await db
    .select({ prefs: profiles.prefs, accountType: profiles.accountType, group: profiles.groupSlug, levelBn: levels.nameBn, levelEn: levels.nameEn })
    .from(profiles)
    .leftJoin(levels, eq(levels.slug, profiles.levelSlug))
    .where(eq(profiles.userId, userId));
  return row ?? null;
}

/**
 * Gives a member without a username one made from their name (jahidul.shuvo, then shuvo2…), so every
 * profile has a readable address. Safe to call often: does nothing once a username exists.
 */
export async function ensureUsername(userId: string): Promise<string | null> {
  const { usernameBase, pickUsername } = await import("./auto-username");
  const [u] = await db.select({ username: users.username, name: users.name, email: users.email }).from(users).where(eq(users.id, userId));
  if (!u) return null;
  if (u.username) return u.username;
  const base = usernameBase(u.name, u.email);
  const rows = await db.select({ username: users.username }).from(users).where(sql`${users.username} = ${base} or ${users.username} like ${`${base}%`}`);
  const name = pickUsername(base, new Set(rows.map((r) => r.username ?? "")));
  // Only if still empty (a race with the member choosing one keeps theirs); a unique clash just tries later.
  const done = await db.update(users).set({ username: name }).where(and(eq(users.id, userId), isNull(users.username))).returning({ username: users.username }).catch(() => []);
  return done[0]?.username ?? null;
}
