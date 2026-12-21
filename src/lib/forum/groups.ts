import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { forumGroups, forumThreads, forumVotes, groupMembers, users } from "@/lib/db/schema";

import type { Author } from "./index";

/*
 * Discussion groups (Step 11): anyone signed in can join a public group and post in it.
 * Posts are forum threads of kind "post"; likes are thread votes of value 1.
 */

export type GroupCard = typeof forumGroups.$inferSelect & { joined: boolean };

export const GROUP_CATEGORIES = ["ssc", "hsc", "admission", "job", "general"] as const;

export async function listGroups(viewerId: string | null): Promise<GroupCard[]> {
  const rows = await db.select().from(forumGroups).where(eq(forumGroups.active, true)).orderBy(asc(forumGroups.sort));
  const mine = viewerId ? new Set((await db.select({ g: groupMembers.groupId }).from(groupMembers).where(and(eq(groupMembers.userId, viewerId), eq(groupMembers.banned, false)))).map((r) => r.g)) : new Set<string>();
  return rows.map((g) => ({ ...g, joined: mine.has(g.id) }));
}

export async function myGroups(userId: string) {
  return db
    .select({ id: forumGroups.id, slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn, category: forumGroups.category })
    .from(groupMembers)
    .innerJoin(forumGroups, eq(forumGroups.id, groupMembers.groupId))
    .where(and(eq(groupMembers.userId, userId), eq(groupMembers.banned, false), eq(forumGroups.active, true)))
    .orderBy(asc(forumGroups.sort));
}

export async function getGroup(slug: string, viewerId: string | null) {
  const [g] = await db.select().from(forumGroups).where(and(eq(forumGroups.slug, slug), eq(forumGroups.active, true)));
  if (!g) return null;
  let membership: { role: string; banned: boolean } | null = null;
  if (viewerId) {
    const [m] = await db.select({ role: groupMembers.role, banned: groupMembers.banned }).from(groupMembers).where(and(eq(groupMembers.groupId, g.id), eq(groupMembers.userId, viewerId)));
    membership = m ?? null;
  }
  return { group: g, membership };
}

/** Join (true) or leave (false) a group; keeps the member count in step. */
export async function setMembership(userId: string, groupId: string, join: boolean): Promise<"ok" | "banned" | "not_found"> {
  const [g] = await db.select({ id: forumGroups.id }).from(forumGroups).where(and(eq(forumGroups.id, groupId), eq(forumGroups.active, true)));
  if (!g) return "not_found";
  const [m] = await db.select({ banned: groupMembers.banned }).from(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  if (m?.banned) return "banned";
  if (join && !m) {
    await db.insert(groupMembers).values({ groupId, userId }).onConflictDoNothing();
    await db.update(forumGroups).set({ memberCount: sql`${forumGroups.memberCount} + 1` }).where(eq(forumGroups.id, groupId));
  } else if (!join && m) {
    await db.delete(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    await db.update(forumGroups).set({ memberCount: sql`greatest(${forumGroups.memberCount} - 1, 0)` }).where(eq(forumGroups.id, groupId));
  }
  return "ok";
}

export type PostItem = {
  id: string;
  body: string;
  anonymous: boolean;
  author: Author | null;
  mine: boolean;
  likes: number;
  liked: boolean;
  commentCount: number;
  pinned: boolean;
  createdAt: string;
  editedAt: string | null;
  /** null: a member's own post (not in a group), on their profile and in the feed. */
  group: { slug: string; nameBn: string; nameEn: string } | null;
};

const authorCols = { id: users.id, name: users.name, image: users.image, username: users.username, role: users.role };

export async function toPosts(rows: { t: typeof forumThreads.$inferSelect; a: Author; g: { slug: string | null; nameBn: string | null; nameEn: string | null } | null }[], viewer: { id: string; staff: boolean } | null): Promise<PostItem[]> {
  const liked = viewer && rows.length
    ? new Set(
        (
          await db
            .select({ id: forumVotes.targetId })
            .from(forumVotes)
            .where(and(eq(forumVotes.userId, viewer.id), eq(forumVotes.targetType, "thread"), inArray(forumVotes.targetId, rows.map((r) => r.t.id))))
        ).map((v) => v.id),
      )
    : new Set<string>();
  return rows.map(({ t, a, g }) => ({
    id: t.id,
    body: t.body,
    anonymous: t.anonymous,
    author: t.anonymous && !viewer?.staff ? null : a,
    mine: viewer?.id === t.authorId,
    likes: t.score,
    liked: liked.has(t.id),
    commentCount: t.commentCount,
    pinned: t.pinned,
    createdAt: t.createdAt.toISOString(),
    editedAt: t.editedAt?.toISOString() ?? null,
    group: g?.slug ? { slug: g.slug, nameBn: g.nameBn ?? g.slug, nameEn: g.nameEn ?? g.slug } : null,
  }));
}

function postQuery() {
  return db
    .select({ t: forumThreads, a: authorCols, g: { slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn } })
    .from(forumThreads)
    .innerJoin(users, eq(users.id, forumThreads.authorId))
    .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId));
}

const visible = (staff: boolean) => (staff ? sql`${forumThreads.status} <> 'deleted'` : sql`${forumThreads.status} in ('open', 'closed')`);

/** A group's posts, pinned first, newest next. */
export async function groupPosts(groupId: string, viewer: { id: string; staff: boolean } | null, limit = 20, offset = 0) {
  const rows = await postQuery()
    .where(and(eq(forumThreads.groupId, groupId), eq(forumThreads.kind, "post"), visible(!!viewer?.staff)))
    .orderBy(desc(forumThreads.pinned), desc(forumThreads.createdAt))
    .limit(limit)
    .offset(offset);
  return toPosts(rows, viewer);
}

/** Newest posts from the groups a member joined (their community home). */
export async function postsFromMyGroups(viewer: { id: string; staff: boolean }, limit = 10) {
  const rows = await postQuery()
    .where(
      and(
        eq(forumThreads.kind, "post"),
        visible(false),
        inArray(forumThreads.groupId, db.select({ g: groupMembers.groupId }).from(groupMembers).where(and(eq(groupMembers.userId, viewer.id), eq(groupMembers.banned, false)))),
      ),
    )
    .orderBy(desc(forumThreads.createdAt))
    .limit(limit);
  return toPosts(rows, viewer);
}

/** Posts by id (feed cards), any group or none, in the given order; hidden ones dropped. */
export async function postsByIds(ids: string[], viewer: { id: string; staff: boolean } | null): Promise<PostItem[]> {
  if (!ids.length) return [];
  const rows = await postQuery().where(and(inArray(forumThreads.id, ids), eq(forumThreads.kind, "post"), visible(false)));
  const posts = await toPosts(rows, viewer);
  const by = new Map(posts.map((p) => [p.id, p]));
  return ids.map((id) => by.get(id)).filter((p): p is PostItem => !!p);
}

export async function getPost(id: string, viewer: { id: string; staff: boolean } | null) {
  const [row] = await postQuery().where(and(eq(forumThreads.id, id), eq(forumThreads.kind, "post"), visible(!!viewer?.staff)));
  if (!row) return null;
  const [p] = await toPosts([row], viewer);
  return { ...p, status: row.t.status, groupId: row.t.groupId };
}
