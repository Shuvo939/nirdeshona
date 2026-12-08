import "server-only";

import { and, desc, eq, inArray, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { articleReactions, articles, bookmarks, users } from "@/lib/db/schema";

import { postReacted, postSaved } from "@/lib/counters/post-stats";

import { REACTIONS, type Reaction } from "./reaction-kinds";

export { REACTIONS, type Reaction };

export type ReactionSummary = { counts: Record<Reaction, number>; total: number; mine: Reaction | null; saved: boolean };

export type Reactor = { id: string; name: string; image: string | null; role: string; username: string | null; kind: Reaction };

const empty = () => Object.fromEntries(REACTIONS.map((r) => [r, 0])) as Record<Reaction, number>;

/*
 * The Bangla and English versions of an article are one post: they share reactions and
 * comments. New rows are written to the thread id (the original, which the translation
 * points to with `translationOf`); reads cover every id in the family, so rows written
 * before two versions were linked still count.
 */
export async function articleFamily(articleId: string): Promise<{ threadId: string; ids: string[] }> {
  const [self] = await db.select({ id: articles.id, of: articles.translationOf, postId: articles.postId }).from(articles).where(eq(articles.id, articleId));
  if (!self) return { threadId: articleId, ids: [articleId] };
  // The thread stays on an existing article row (comments reference articles), so it is the original.
  const threadId = self.of ?? self.id;
  const rows = await db
    .select({ id: articles.id })
    .from(articles)
    .where(or(eq(articles.id, threadId), eq(articles.translationOf, threadId), self.postId ? eq(articles.postId, self.postId) : undefined));
  return { threadId, ids: [...new Set([threadId, articleId, ...rows.map((r) => r.id)])] };
}

/** Each reader's newest reaction across the family (a reader counts once). */
function latestPerUser(ids: string[]) {
  return db
    .selectDistinctOn([articleReactions.userId], { userId: articleReactions.userId, kind: articleReactions.kind })
    .from(articleReactions)
    .where(inArray(articleReactions.articleId, ids))
    .orderBy(articleReactions.userId, desc(articleReactions.createdAt))
    .as("latest");
}

export async function reactionSummary(articleId: string, userId: string | null): Promise<ReactionSummary> {
  const counts = empty();
  try {
    const { ids } = await articleFamily(articleId);
    const latest = latestPerUser(ids);
    const [rows, mine, saved] = await Promise.all([
      db.select({ kind: latest.kind, n: sql<number>`count(*)::int` }).from(latest).groupBy(latest.kind),
      userId ? db.select({ kind: latest.kind }).from(latest).where(eq(latest.userId, userId)) : Promise.resolve([]),
      userId ? db.select({ a: bookmarks.articleId }).from(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId))) : Promise.resolve([]),
    ]);
    for (const r of rows) counts[r.kind as Reaction] = r.n;
    const total = REACTIONS.reduce((n, r) => n + counts[r], 0);
    return { counts, total, mine: (mine[0]?.kind as Reaction | undefined) ?? null, saved: saved.length > 0 };
  } catch {
    return { counts, total: 0, mine: null, saved: false };
  }
}

/**
 * Sets exactly this reaction (or none) — never toggles, so a double tap or a retried request
 * can't flip it back. Older rows of the same reader on other versions are removed.
 */
export async function setReaction(articleId: string, userId: string, kind: Reaction | null): Promise<void> {
  const { threadId, ids } = await articleFamily(articleId);
  await db.delete(articleReactions).where(and(inArray(articleReactions.articleId, ids), eq(articleReactions.userId, userId)));
  if (kind) await db.insert(articleReactions).values({ articleId: threadId, userId, kind });
  await postReacted(ids, userId, kind);
}

/** Everything a post's counter object needs (see lib/counters/post-stats.ts). */
export async function postSeed(articleId: string): Promise<{ reactions: { user: string; kind: string }[]; saves: { article: string; user: string }[] }> {
  const { ids } = await articleFamily(articleId);
  const latest = latestPerUser(ids);
  const [reactions, saves] = await Promise.all([
    db.select({ user: latest.userId, kind: latest.kind }).from(latest),
    db.select({ article: bookmarks.articleId, user: bookmarks.userId }).from(bookmarks).where(inArray(bookmarks.articleId, ids)),
  ]);
  return { reactions, saves };
}

/** A summary from the counter object's numbers (same shape as reactionSummary). */
export function summaryFrom(r: { counts: Record<string, number>; mine: string | null; saved: boolean }): ReactionSummary {
  const counts = empty();
  for (const k of REACTIONS) counts[k] = r.counts[k] ?? 0;
  return { counts, total: REACTIONS.reduce((n, k) => n + counts[k], 0), mine: (r.mine as Reaction | null) ?? null, saved: r.saved };
}

/** Who reacted, newest first (for the "who reacted" sheet). */
export async function articleReactors(articleId: string, limit = 200): Promise<Reactor[]> {
  const { ids } = await articleFamily(articleId);
  const rows = await db
    .selectDistinctOn([articleReactions.userId], {
      id: users.id,
      name: users.name,
      image: users.image,
      role: users.role,
      username: users.username,
      kind: articleReactions.kind,
      at: articleReactions.createdAt,
    })
    .from(articleReactions)
    .innerJoin(users, eq(users.id, articleReactions.userId))
    .where(and(inArray(articleReactions.articleId, ids), eq(users.banned, false)))
    .orderBy(articleReactions.userId, desc(articleReactions.createdAt))
    .limit(limit);
  return rows
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map((r) => ({ id: r.id, name: r.name, image: r.image, role: r.role, username: r.username, kind: r.kind as Reaction }));
}

export async function toggleBookmark(articleId: string, userId: string): Promise<boolean> {
  const del = await db.delete(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId))).returning({ a: bookmarks.articleId });
  const saved = del.length === 0;
  if (saved) await db.insert(bookmarks).values({ articleId, userId }).onConflictDoNothing();
  const { ids } = await articleFamily(articleId);
  await postSaved(ids, articleId, userId, saved);
  return saved;
}
