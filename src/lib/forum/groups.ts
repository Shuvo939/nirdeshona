import "server-only";

import { publicUrl } from "@/lib/storage/url";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { forumGroups, forumThreads, forumVotes, groupMembers, threadBookmarks, threadFollows, tutorProfiles, users } from "@/lib/db/schema";
import type { CardThread } from "@/lib/feed/card";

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
  group: { slug: string; nameBn: string; nameEn: string; image?: string | null } | null;
  views: number;
  saved: boolean;
  following: boolean;
  /** The author is a verified tutor (their posts look like a tutor's). */
  tutor: boolean;
};

/** A group post as the shared card (components/feed/post-card.tsx) shows it. */
export function postToCard(p: PostItem, locale: "bn" | "en"): CardThread {
  return {
    kind: "post",
    id: p.id,
    title: null,
    body: p.body,
    anonymous: p.anonymous,
    author: p.author ? { id: p.author.id, name: p.author.name, image: p.author.image, username: p.author.username, tutor: p.tutor } : null,
    group: p.group ? { slug: p.group.slug, name: locale === "en" ? p.group.nameEn : p.group.nameBn, image: p.group.image ?? null } : null,
    likes: p.likes,
    liked: p.liked,
    comments: p.commentCount,
    answers: 0,
    solved: false,
    views: p.views,
    createdAt: p.createdAt,
    editedAt: p.editedAt,
    pinned: p.pinned,
    mine: p.mine,
    saved: p.saved,
    following: p.following,
  };
}

/** For these threads: which the viewer liked, saved and follows. */
export async function viewerMarks(viewerId: string | null, ids: string[]) {
  if (!viewerId || !ids.length) return { liked: new Set<string>(), saved: new Set<string>(), following: new Set<string>() };
  const [l, s, f] = await Promise.all([
    db.select({ id: forumVotes.targetId }).from(forumVotes).where(and(eq(forumVotes.userId, viewerId), eq(forumVotes.targetType, "thread"), sql`${forumVotes.value} > 0`, inArray(forumVotes.targetId, ids))),
    db.select({ id: threadBookmarks.threadId }).from(threadBookmarks).where(and(eq(threadBookmarks.userId, viewerId), inArray(threadBookmarks.threadId, ids))),
    db.select({ id: threadFollows.threadId }).from(threadFollows).where(and(eq(threadFollows.userId, viewerId), inArray(threadFollows.threadId, ids))),
  ]);
  return { liked: new Set(l.map((r) => r.id)), saved: new Set(s.map((r) => r.id)), following: new Set(f.map((r) => r.id)) };
}

/** Which of these people are verified tutors. */
export async function verifiedTutors(userIds: (string | null | undefined)[]): Promise<Set<string>> {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (!ids.length) return new Set();
  const rows = await db.select({ id: tutorProfiles.userId }).from(tutorProfiles).where(and(inArray(tutorProfiles.userId, ids), eq(tutorProfiles.status, "verified")));
  return new Set(rows.map((r) => r.id));
}

const authorCols = { id: users.id, name: users.name, image: users.image, username: users.username, role: users.role };

export async function toPosts(rows: { t: typeof forumThreads.$inferSelect; a: Author; g: { slug: string | null; nameBn: string | null; nameEn: string | null; avatarKey?: string | null } | null }[], viewer: { id: string; staff: boolean } | null): Promise<PostItem[]> {
  const ids = rows.map((r) => r.t.id);
  const [marks, tutors] = await Promise.all([viewerMarks(viewer?.id ?? null, ids), verifiedTutors(rows.filter((r) => !r.t.anonymous).map((r) => r.t.authorId))]);
  return rows.map(({ t, a, g }) => ({
    id: t.id,
    body: t.body,
    anonymous: t.anonymous,
    author: t.anonymous && !viewer?.staff ? null : a,
    mine: viewer?.id === t.authorId,
    likes: t.score,
    liked: marks.liked.has(t.id),
    commentCount: t.commentCount,
    pinned: t.pinned,
    createdAt: t.createdAt.toISOString(),
    editedAt: t.editedAt?.toISOString() ?? null,
    group: g?.slug ? { slug: g.slug, nameBn: g.nameBn ?? g.slug, nameEn: g.nameEn ?? g.slug, image: publicUrl(g.avatarKey) } : null,
    views: t.viewCount,
    saved: marks.saved.has(t.id),
    following: marks.following.has(t.id),
    tutor: !t.anonymous && tutors.has(t.authorId),
  }));
}

function postQuery() {
  return db
    .select({ t: forumThreads, a: authorCols, g: { slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn, avatarKey: forumGroups.avatarKey } })
    .from(forumThreads)
    .innerJoin(users, eq(users.id, forumThreads.authorId))
    .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId));
}

const visible = (staff: boolean) => (staff ? sql`${forumThreads.status} <> 'deleted'` : sql`${forumThreads.status} in ('open', 'closed')`);

/** A group's posts, pinned first, newest next. */
export type GroupSort = "new" | "top" | "active";

/** A group's posts, pinned first, then newest / most reacted / most recently active. */
export async function groupPosts(groupId: string, viewer: { id: string; staff: boolean } | null, limit = 20, offset = 0, sort: GroupSort = "new") {
  const order =
    sort === "top"
      ? [desc(forumThreads.score), desc(forumThreads.commentCount), desc(forumThreads.createdAt)]
      : sort === "active"
        ? [desc(forumThreads.lastActivityAt)]
        : [desc(forumThreads.createdAt)];
  const rows = await postQuery()
    .where(and(eq(forumThreads.groupId, groupId), eq(forumThreads.kind, "post"), visible(!!viewer?.staff)))
    .orderBy(desc(forumThreads.pinned), ...order)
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
