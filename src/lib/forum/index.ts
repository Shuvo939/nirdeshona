import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { nudgeDisha } from "@/lib/registry/nudge";
import { forumGroups, forumThreads, forumVotes, groupMembers, threadFollows } from "@/lib/db/schema";
import { hasBadWords } from "@/lib/community/moderation";
import type { Locale } from "@/lib/i18n/config";

import { normalizeTags } from "./rules";

/*
 * Posts in the community's groups. Counters on the thread row (comments, score) are kept in step here
 * so lists never count rows. Anonymous posts hide the author from everyone but staff.
 * (Q&A was removed in December 2026: its rows stay in the database, and the answers staff picked
 * are still read for the FAQ page.)
 */

export type ForumError = "bad_words" | "not_found" | "forbidden" | "slow" | "duplicate" | "not_member";

const SLOW_MS = 30_000;

/** A new post in a group the author belongs to. */
export async function createThread(
  user: { id: string; staff: boolean },
  input: { body: string; tags?: string[] | string; anonymous?: boolean; groupId: string; locale: Locale },
): Promise<{ ok: true; id: string } | { ok: false; error: ForumError }> {
  if (hasBadWords(input.body)) return { ok: false, error: "bad_words" };
  const [m] = await db
    .select({ banned: groupMembers.banned })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, user.id)));
  if (!m || m.banned) return { ok: false, error: "not_member" };
  if (!user.staff) {
    const [last] = await db
      .select({ at: forumThreads.createdAt, body: forumThreads.body })
      .from(forumThreads)
      .where(eq(forumThreads.authorId, user.id))
      .orderBy(desc(forumThreads.createdAt))
      .limit(1);
    if (last && Date.now() - last.at.getTime() < SLOW_MS) return { ok: false, error: "slow" };
    if (last && last.body === input.body) return { ok: false, error: "duplicate" };
  }
  const [row] = await db
    .insert(forumThreads)
    .values({
      kind: "post",
      groupId: input.groupId,
      authorId: user.id,
      anonymous: !!input.anonymous,
      body: input.body.trim(),
      tags: normalizeTags(input.tags ?? []),
      locale: input.locale,
    })
    .returning({ id: forumThreads.id });
  await db.insert(threadFollows).values({ threadId: row.id, userId: user.id }).onConflictDoNothing();
  await db.update(forumGroups).set({ postCount: sql`${forumGroups.postCount} + 1` }).where(eq(forumGroups.id, input.groupId));
  nudgeDisha();
  return { ok: true, id: row.id };
}

export async function editThread(user: { id: string; staff: boolean }, id: string, input: { body: string; tags?: string[] | string }) {
  const [t] = await db.select().from(forumThreads).where(eq(forumThreads.id, id));
  if (!t || t.status === "deleted") return { ok: false as const, error: "not_found" as ForumError };
  if (t.authorId !== user.id && !user.staff) return { ok: false as const, error: "forbidden" as ForumError };
  if (hasBadWords(input.body)) return { ok: false as const, error: "bad_words" as ForumError };
  await db
    .update(forumThreads)
    .set({ body: input.body.trim(), tags: input.tags === undefined ? t.tags : normalizeTags(input.tags), editedAt: new Date() })
    .where(eq(forumThreads.id, id));
  nudgeDisha();
  return { ok: true as const };
}

/** The author removes their thread (soft); staff hide, close or reopen. */
export async function setThreadStatus(user: { id: string; staff: boolean }, id: string, status: "open" | "closed" | "hidden" | "deleted") {
  const [t] = await db.select({ authorId: forumThreads.authorId, status: forumThreads.status, groupId: forumThreads.groupId }).from(forumThreads).where(eq(forumThreads.id, id));
  if (!t) return false;
  const own = t.authorId === user.id;
  if (!(user.staff || (own && status === "deleted"))) return false;
  // "Deleted" is only ever the author's own act (it goes to their Trash); staff removing someone
  // else's post hide it instead, so it stays in moderation and never lands in the author's bin.
  if (status === "deleted" && !own) status = "hidden";
  if (status === "deleted" && t.status === "deleted") return true;
  await db
    .update(forumThreads)
    .set(
      status === "deleted"
        ? { status, deletedAt: new Date(), trashedFrom: t.status }
        : { status, deletedAt: null, trashedFrom: null },
    )
    .where(eq(forumThreads.id, id));
  if (t.groupId && status === "deleted" && t.status !== "deleted") {
    await db.update(forumGroups).set({ postCount: sql`greatest(${forumGroups.postCount} - 1, 0)` }).where(eq(forumGroups.id, t.groupId));
  }
  nudgeDisha();
  return true;
}

export async function setThreadFlags(id: string, flags: { faq?: boolean; pinned?: boolean }) {
  await db.update(forumThreads).set(flags).where(eq(forumThreads.id, id));
}

/** Like a post (1) or take it back (0). A member may like their own post; it earns no points. */
export async function vote(userId: string, id: string, value: 0 | 1) {
  const [target] = await db.select({ id: forumThreads.id }).from(forumThreads).where(and(eq(forumThreads.id, id), eq(forumThreads.kind, "post")));
  if (!target) return { ok: false as const, error: "not_found" as ForumError };
  const mine = and(eq(forumVotes.userId, userId), eq(forumVotes.targetType, "thread"), eq(forumVotes.targetId, id));
  const [cur] = await db.select({ value: forumVotes.value }).from(forumVotes).where(mine);
  const before = cur?.value ?? 0;
  if (before === value) return { ok: true as const, delta: 0 };
  if (value === 0) await db.delete(forumVotes).where(mine);
  else
    await db
      .insert(forumVotes)
      .values({ userId, targetType: "thread", targetId: id, value })
      .onConflictDoUpdate({ target: [forumVotes.userId, forumVotes.targetType, forumVotes.targetId], set: { value, createdAt: new Date() } });
  const delta = value - before;
  await db.update(forumThreads).set({ score: sql`${forumThreads.score} + ${delta}` }).where(eq(forumThreads.id, id));
  return { ok: true as const, delta };
}

export async function toggleFollow(userId: string, threadId: string): Promise<boolean> {
  const del = await db.delete(threadFollows).where(and(eq(threadFollows.threadId, threadId), eq(threadFollows.userId, userId))).returning({ u: threadFollows.userId });
  if (del.length) return false;
  await db.insert(threadFollows).values({ threadId, userId }).onConflictDoNothing();
  return true;
}

/** Count one view per reader per day on the client side; here just add it. */
export async function addThreadView(id: string) {
  await db.update(forumThreads).set({ viewCount: sql`${forumThreads.viewCount} + 1` }).where(eq(forumThreads.id, id));
}

/** Keep the thread's comment counter in step after a comment is added or removed. */
export async function syncThreadComments(threadId: string) {
  await db.execute(sql`update forum_threads set comment_count = (select count(*) from comments where thread_id = ${threadId} and status = 'visible'), last_activity_at = now() where id = ${threadId}`);
}

/** FAQ: questions staff picked, with their best (or top) answer. */
export async function faqEntries(limit = 100) {
  const rows = await db.execute<{ id: string; title: string; tags: string[]; answer: string | null }>(sql`
    select t.id, t.title, t.tags,
      coalesce((select body from forum_answers where id = t.accepted_answer_id and status = 'visible'),
               (select body from forum_answers where thread_id = t.id and status = 'visible' order by score desc, created_at limit 1)) as answer
    from forum_threads t where t.faq and t.kind = 'question' and t.status in ('open', 'closed')
    order by t.score desc, t.created_at limit ${limit}`);
  return [...rows];
}

