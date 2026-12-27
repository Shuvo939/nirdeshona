import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, lte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { ownCards } from "@/lib/db/schema";
import { textHash } from "@/lib/notes/summary-rules";

import { MAX_BOX, nextBox, nextDue } from "./srs";

/*
 * A member's own revision cards: front and back in their own words (own_cards). They come from the
 * tools (a quiz's wrong answers, a PDF's definitions, Disha's answers) or are typed, and return on
 * the same days as the question bank's cards (lib/study/srs).
 */

export const CARD_SOURCES = ["quiz", "pdf", "disha", "self"] as const;
export type CardSource = (typeof CARD_SOURCES)[number];
export type OwnCard = { id: string; front: string; back: string; source: CardSource; box: number };
export const FRONT_MAX = 1500;
export const BACK_MAX = 3000;
/** Plenty for anyone; stops a runaway script. */
const CARDS_MAX = 5000;

/** Adds cards (one already there, or in the Trash, comes back due now). Answers how many are now in revision. */
export async function addOwnCards(userId: string, cards: { front: string; back: string }[], source: CardSource): Promise<number> {
  const rows = [...new Map(cards.map((c) => ({ front: c.front.trim().slice(0, FRONT_MAX), back: c.back.trim().slice(0, BACK_MAX) })).filter((c) => c.front && c.back).map((c) => [textHash(c.front, "bn"), c])).entries()];
  if (!rows.length) return 0;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(ownCards).where(eq(ownCards.userId, userId));
  if (n + rows.length > CARDS_MAX) return 0;
  const done = await db
    .insert(ownCards)
    .values(rows.map(([frontHash, c]) => ({ userId, ...c, source, frontHash })))
    .onConflictDoUpdate({ target: [ownCards.userId, ownCards.frontHash], set: { back: sql`excluded.back`, box: 1, dueAt: sql`now()`, trashedAt: null } })
    .returning({ id: ownCards.id });
  return done.length;
}

const live = (userId: string) => and(eq(ownCards.userId, userId), isNull(ownCards.trashedAt));
const cols = { id: ownCards.id, front: ownCards.front, back: ownCards.back, source: ownCards.source, box: ownCards.box };

export async function ownCardStats(userId: string): Promise<{ due: number; total: number; mastered: number }> {
  const [r] = await db
    .select({ total: sql<number>`count(*)::int`, due: sql<number>`count(*) filter (where ${ownCards.dueAt} <= now())::int`, mastered: sql<number>`count(*) filter (where ${ownCards.box} = ${MAX_BOX})::int` })
    .from(ownCards)
    .where(live(userId));
  return r;
}

export async function dueOwnCards(userId: string, limit = 20): Promise<OwnCard[]> {
  return (await db.select(cols).from(ownCards).where(and(live(userId), lte(ownCards.dueAt, new Date()))).orderBy(asc(ownCards.box), asc(ownCards.dueAt)).limit(limit)) as OwnCard[];
}

export async function listOwnCards(userId: string, limit = 500): Promise<OwnCard[]> {
  return (await db.select(cols).from(ownCards).where(live(userId)).orderBy(desc(ownCards.createdAt)).limit(limit)) as OwnCard[];
}

/** They said whether they knew it; the card moves like any other. */
export async function answerOwnCard(userId: string, id: string, knew: boolean): Promise<{ box: number; dueAt: string } | null> {
  const [c] = await db.select().from(ownCards).where(and(eq(ownCards.id, id), live(userId)));
  if (!c) return null;
  const box = nextBox(c.box, knew);
  const dueAt = nextDue(box, knew);
  await db.update(ownCards).set({ box, dueAt, reps: c.reps + 1, lapses: c.lapses + (knew ? 0 : 1) }).where(eq(ownCards.id, id));
  return { box, dueAt: dueAt.toISOString() };
}

export async function editOwnCard(userId: string, id: string, card: { front: string; back: string }): Promise<boolean> {
  const front = card.front.trim().slice(0, FRONT_MAX);
  const back = card.back.trim().slice(0, BACK_MAX);
  if (!front || !back) return false;
  const frontHash = textHash(front, "bn");
  const [same] = await db.select({ id: ownCards.id }).from(ownCards).where(and(eq(ownCards.userId, userId), eq(ownCards.frontHash, frontHash)));
  if (same && same.id !== id) return false;
  return (await db.update(ownCards).set({ front, back, frontHash }).where(and(eq(ownCards.id, id), live(userId))).returning({ id: ownCards.id })).length > 0;
}

export async function trashOwnCards(userId: string, ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  return (await db.update(ownCards).set({ trashedAt: new Date() }).where(and(inArray(ownCards.id, ids), live(userId))).returning({ id: ownCards.id })).length;
}

/* ---------------------------------------------------------------- Trash */

export const trashedCards = (userId: string) =>
  db.select({ id: ownCards.id, front: ownCards.front, back: ownCards.back, at: ownCards.trashedAt }).from(ownCards).where(and(eq(ownCards.userId, userId), isNotNull(ownCards.trashedAt))).orderBy(desc(ownCards.trashedAt)).limit(200);
const binned = (userId: string, id: string) => and(eq(ownCards.id, id), eq(ownCards.userId, userId), isNotNull(ownCards.trashedAt));
export const restoreCard = async (userId: string, id: string) => (await db.update(ownCards).set({ trashedAt: null }).where(binned(userId, id)).returning({ id: ownCards.id })).length > 0;
export const eraseCard = async (userId: string, id: string) => (await db.delete(ownCards).where(binned(userId, id)).returning({ id: ownCards.id })).length > 0;
export const eraseOldCards = async (before: Date) => (await db.delete(ownCards).where(lt(ownCards.trashedAt, before)).returning({ id: ownCards.id })).length;
