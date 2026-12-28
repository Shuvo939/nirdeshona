import "server-only";

import { and, count, desc, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, quoteAuthors as people, quoteCollectionItems as items, quoteCollections as sets, quotes, quoteSaves, users } from "@/lib/db/schema";

import { cols, plain, quoteShown, shown, type QuoteItem } from "./queries";

/*
 * A reader's own folders of quotes, beside "all saved" (quote_saves). A folder is private until its owner
 * shares it; a deleted one waits in their Trash for 30 days.
 */
export const SETS_MAX = 60;
export const SET_ITEMS_MAX = 500;
export const SET_NAME_MAX = 60;

const mine = (userId: string, id?: string) => and(eq(sets.userId, userId), isNull(sets.trashedAt), id ? eq(sets.id, id) : undefined);

export type QuoteSet = { id: string; name: string; isPublic: boolean; n: number; has: boolean };

/** The reader's folders, the last used first. `has`: does it hold this quote? */
export async function mySets(userId: string, quoteId?: string): Promise<QuoteSet[]> {
  return db
    .select({
      id: sets.id,
      name: sets.name,
      isPublic: sets.isPublic,
      n: sql<number>`(select count(*)::int from quote_collection_items i join quotes q on q.id = i.quote_id and q.status = 'published' where i.collection_id = quote_collections.id)`,
      has: quoteId ? sql<boolean>`exists (select 1 from quote_collection_items i where i.collection_id = quote_collections.id and i.quote_id = ${quoteId})` : sql<boolean>`false`,
    })
    .from(sets)
    .where(mine(userId))
    .orderBy(desc(sets.updatedAt))
    .limit(SETS_MAX);
}

export async function createSet(userId: string, name: string): Promise<string | "full"> {
  const [{ n }] = await db.select({ n: count() }).from(sets).where(mine(userId));
  if (n >= SETS_MAX) return "full";
  const [r] = await db.insert(sets).values({ userId, name }).returning({ id: sets.id });
  return r.id;
}

export async function updateSet(userId: string, id: string, to: { name?: string; isPublic?: boolean }): Promise<boolean> {
  return (await db.update(sets).set({ ...to, updatedAt: new Date() }).where(mine(userId, id)).returning({ id: sets.id })).length > 0;
}

/** Put a quote in, or take it out. Putting one in saves it too. */
export async function putInSet(userId: string, id: string, quoteId: string, on: boolean): Promise<"ok" | "full" | "not_found"> {
  const [own] = await db.select({ id: sets.id }).from(sets).where(mine(userId, id));
  if (!own) return "not_found";
  if (!on) {
    await db.delete(items).where(and(eq(items.collectionId, id), eq(items.quoteId, quoteId)));
    return "ok";
  }
  if (!(await quoteShown(quoteId))) return "not_found";
  const [{ n }] = await db.select({ n: count() }).from(items).where(eq(items.collectionId, id));
  if (n >= SET_ITEMS_MAX) return "full";
  await db.insert(items).values({ collectionId: id, quoteId }).onConflictDoNothing();
  await db.insert(quoteSaves).values({ userId, quoteId }).onConflictDoNothing();
  await db.update(sets).set({ updatedAt: new Date() }).where(eq(sets.id, id));
  return "ok";
}

/** One folder for whoever may see it: its owner, or anyone once it is shared. */
export async function getSet(id: string, viewerId: string | null, locale: string, limit: number, offset = 0): Promise<{ id: string; name: string; isPublic: boolean; own: boolean; owner: string; n: number; quotes: QuoteItem[] } | null> {
  const [s] = await db
    .select({ id: sets.id, name: sets.name, isPublic: sets.isPublic, userId: sets.userId, owner: users.name })
    .from(sets)
    .innerJoin(users, eq(users.id, sets.userId))
    .where(and(eq(sets.id, id), isNull(sets.trashedAt), eq(users.banned, false)));
  if (!s) return null;
  const own = s.userId === viewerId;
  if (!own && !s.isPublic) return null;
  const inSet = and(eq(items.collectionId, id), shown);
  const [rows, [{ n }]] = await Promise.all([
    db
      .select(cols(locale))
      .from(items)
      .innerJoin(quotes, eq(quotes.id, items.quoteId))
      .leftJoin(categories, eq(categories.id, quotes.categoryId))
      .leftJoin(people, eq(people.id, quotes.authorId))
      .where(inSet)
      .orderBy(desc(items.createdAt), desc(items.quoteId))
      .limit(limit)
      .offset(offset),
    db.select({ n: count() }).from(items).innerJoin(quotes, eq(quotes.id, items.quoteId)).where(inSet),
  ]);
  return { id: s.id, name: s.name, isPublic: s.isPublic, own, owner: s.owner, n, quotes: rows.map(plain) };
}

/* ---------------------------------------------------------------- Trash (lib/trash/member) */

export const deleteSet = async (userId: string, id: string) => (await db.update(sets).set({ trashedAt: new Date() }).where(mine(userId, id)).returning({ id: sets.id })).length > 0;
const binned = (userId: string, id: string) => and(eq(sets.userId, userId), eq(sets.id, id), isNotNull(sets.trashedAt));
export const trashedQuoteSets = (userId: string) => db.select({ id: sets.id, name: sets.name, at: sets.trashedAt }).from(sets).where(and(eq(sets.userId, userId), isNotNull(sets.trashedAt))).orderBy(desc(sets.trashedAt)).limit(200);
export const restoreQuoteSet = async (userId: string, id: string) => (await db.update(sets).set({ trashedAt: null }).where(binned(userId, id)).returning({ id: sets.id })).length > 0;
export const eraseQuoteSet = async (userId: string, id: string) => (await db.delete(sets).where(binned(userId, id)).returning({ id: sets.id })).length > 0;
export const eraseOldQuoteSets = async (before: Date) => (await db.delete(sets).where(lt(sets.trashedAt, before)).returning({ id: sets.id })).length;
