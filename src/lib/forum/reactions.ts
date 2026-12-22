import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { forumThreads, forumVotes, threadBookmarks, users } from "@/lib/db/schema";
import { REACTIONS, type Reaction } from "@/lib/community/reaction-kinds";
import type { ReactionSummary, Reactor } from "@/lib/community/reactions";

/*
 * Reactions on posts and questions, the same six as on blog posts. They live in forum_votes (a
 * positive vote with `reaction`; null there = like), so a post's score stays its reaction count and
 * everything that ranks by likes keeps working.
 */
const empty = () => Object.fromEntries(REACTIONS.map((r) => [r, 0])) as Record<Reaction, number>;
const kindOf = sql<string>`coalesce(${forumVotes.reaction}, 'like')`;

export async function threadReactionSummary(threadId: string, userId: string | null): Promise<ReactionSummary> {
  const counts = empty();
  const where = and(eq(forumVotes.targetType, "thread"), eq(forumVotes.targetId, threadId), sql`${forumVotes.value} > 0`);
  const [rows, mine, saved] = await Promise.all([
    db.select({ kind: kindOf, n: sql<number>`count(*)::int` }).from(forumVotes).where(where).groupBy(kindOf),
    userId ? db.select({ kind: kindOf }).from(forumVotes).where(and(where, eq(forumVotes.userId, userId))) : Promise.resolve([]),
    userId ? db.select({ t: threadBookmarks.threadId }).from(threadBookmarks).where(and(eq(threadBookmarks.threadId, threadId), eq(threadBookmarks.userId, userId))) : Promise.resolve([]),
  ]);
  for (const r of rows) if ((REACTIONS as readonly string[]).includes(r.kind)) counts[r.kind as Reaction] += r.n;
  const total = REACTIONS.reduce((n, r) => n + counts[r], 0);
  return { counts, total, mine: (mine[0]?.kind as Reaction | undefined) ?? null, saved: saved.length > 0 };
}

export type ThreadReactError = "not_found" | "own";

/**
 * Sets exactly this reaction (or none) on a visible post or question. A member may react to their own
 * post (no points for it), not to their own question.
 */
export async function setThreadReaction(userId: string, threadId: string, kind: Reaction | null): Promise<{ ok: true } | { ok: false; error: ThreadReactError }> {
  const [t] = await db
    .select({ authorId: forumThreads.authorId, kind: forumThreads.kind })
    .from(forumThreads)
    .where(and(eq(forumThreads.id, threadId), sql`${forumThreads.status} in ('open', 'closed')`));
  if (!t) return { ok: false, error: "not_found" };
  if (t.authorId === userId && t.kind !== "post") return { ok: false, error: "own" };
  const key = and(eq(forumVotes.userId, userId), eq(forumVotes.targetType, "thread"), eq(forumVotes.targetId, threadId));
  const [cur] = await db.select({ value: forumVotes.value }).from(forumVotes).where(key);
  const before = cur?.value ?? 0;
  if (!kind) {
    if (cur) await db.delete(forumVotes).where(key);
  } else {
    await db
      .insert(forumVotes)
      .values({ userId, targetType: "thread", targetId: threadId, value: 1, reaction: kind === "like" ? null : kind })
      .onConflictDoUpdate({ target: [forumVotes.userId, forumVotes.targetType, forumVotes.targetId], set: { value: 1, reaction: kind === "like" ? null : kind, createdAt: new Date() } });
  }
  const delta = (kind ? 1 : 0) - before;
  if (delta) await db.update(forumThreads).set({ score: sql`${forumThreads.score} + ${delta}` }).where(eq(forumThreads.id, threadId));
  return { ok: true };
}

/** Who reacted to a post or question, newest first (banned members left out). */
export async function threadReactors(threadId: string, limit = 200): Promise<Reactor[]> {
  const rows = await db
    .select({ id: users.id, name: users.name, image: users.image, role: users.role, username: users.username, kind: kindOf })
    .from(forumVotes)
    .innerJoin(users, eq(users.id, forumVotes.userId))
    .where(and(eq(forumVotes.targetType, "thread"), eq(forumVotes.targetId, threadId), sql`${forumVotes.value} > 0`, eq(users.banned, false)))
    .orderBy(desc(forumVotes.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, kind: ((REACTIONS as readonly string[]).includes(r.kind) ? r.kind : "like") as Reaction }));
}
