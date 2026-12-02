import "server-only";

import { and, count, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { articleReactions, bookmarks } from "@/lib/db/schema";

export const REACTIONS = ["like", "love", "helpful", "wow", "sad"] as const;
export type Reaction = (typeof REACTIONS)[number];

export type ReactionSummary = { counts: Record<Reaction, number>; mine: Reaction | null; saved: boolean };

export async function reactionSummary(articleId: string, userId: string | null): Promise<ReactionSummary> {
  const counts = Object.fromEntries(REACTIONS.map((r) => [r, 0])) as Record<Reaction, number>;
  try {
    const [rows, mine, saved] = await Promise.all([
      db.select({ kind: articleReactions.kind, n: count() }).from(articleReactions).where(eq(articleReactions.articleId, articleId)).groupBy(articleReactions.kind),
      userId
        ? db.select({ kind: articleReactions.kind }).from(articleReactions).where(and(eq(articleReactions.articleId, articleId), eq(articleReactions.userId, userId)))
        : Promise.resolve([]),
      userId ? db.select({ a: bookmarks.articleId }).from(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId))) : Promise.resolve([]),
    ]);
    for (const r of rows) counts[r.kind] = r.n;
    return { counts, mine: mine[0]?.kind ?? null, saved: saved.length > 0 };
  } catch {
    return { counts, mine: null, saved: false };
  }
}

/** Same reaction again removes it; a different one replaces it. */
export async function toggleReaction(articleId: string, userId: string, kind: Reaction): Promise<Reaction | null> {
  const [cur] = await db.select({ kind: articleReactions.kind }).from(articleReactions).where(and(eq(articleReactions.articleId, articleId), eq(articleReactions.userId, userId)));
  if (cur?.kind === kind) {
    await db.delete(articleReactions).where(and(eq(articleReactions.articleId, articleId), eq(articleReactions.userId, userId)));
    return null;
  }
  await db
    .insert(articleReactions)
    .values({ articleId, userId, kind })
    .onConflictDoUpdate({ target: [articleReactions.articleId, articleReactions.userId], set: { kind, createdAt: new Date() } });
  return kind;
}

export async function toggleBookmark(articleId: string, userId: string): Promise<boolean> {
  const del = await db.delete(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId))).returning({ a: bookmarks.articleId });
  if (del.length) return false;
  await db.insert(bookmarks).values({ articleId, userId }).onConflictDoNothing();
  return true;
}
