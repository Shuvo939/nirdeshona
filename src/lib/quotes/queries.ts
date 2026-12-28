import "server-only";

import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, quoteLikes, quoteSaves, quotes } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

/*
 * Reads and toggles for the quotes (বাণী) section: browsing with filters, one quote with its
 * neighbours, likes and saves. Only published quotes in the page's language are ever shown.
 */

export type QuoteSort = "latest" | "popular" | "random";

export type QuoteItem = {
  id: string;
  text: string;
  author: string;
  source: string | null;
  locale: string;
  createdAt: string;
  categorySlug: string | null;
  categoryNameBn: string | null;
  categoryNameEn: string | null;
  likes: number;
};

const likesOf = sql<number>`(select count(*)::int from quote_likes ql where ql.quote_id = ${quotes.id})`;

const cols = {
  id: quotes.id,
  text: quotes.text,
  author: quotes.author,
  source: quotes.source,
  locale: quotes.locale,
  createdAt: quotes.createdAt,
  categorySlug: categories.slug,
  categoryNameBn: categories.nameBn,
  categoryNameEn: categories.nameEn,
  likes: likesOf,
};

type Row = Omit<QuoteItem, "createdAt"> & { createdAt: Date };
const plain = (r: Row): QuoteItem => ({ ...r, createdAt: r.createdAt.toISOString() });

const shown = (locale: Locale) => and(eq(quotes.status, "published"), eq(quotes.locale, locale));

/** Escapes LIKE wildcards so a search for "100%" finds the text, not everything. */
const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export async function browseQuotes(opts: {
  locale: Locale;
  sort: QuoteSort;
  categorySlug?: string;
  author?: string;
  q?: string;
  /** Keeps the random order stable while the reader pages through it. */
  seed?: string;
  limit: number;
  offset?: number;
}): Promise<QuoteItem[]> {
  const where = and(
    shown(opts.locale),
    opts.categorySlug ? eq(categories.slug, opts.categorySlug) : undefined,
    opts.author ? eq(quotes.author, opts.author) : undefined,
    opts.q ? or(ilike(quotes.text, like(opts.q)), ilike(quotes.author, like(opts.q)), ilike(quotes.source, like(opts.q))) : undefined,
  );
  const order =
    opts.sort === "popular"
      ? [desc(likesOf), desc(quotes.createdAt)]
      : opts.sort === "random"
        ? [sql`md5(${quotes.id}::text || ${opts.seed ?? "nd"})`]
        : [desc(quotes.createdAt), desc(quotes.id)];
  const rows = await db
    .select(cols)
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(where)
    .orderBy(...order)
    .limit(opts.limit)
    .offset(opts.offset ?? 0);
  return rows.map(plain);
}

export async function getQuote(locale: Locale, id: string): Promise<QuoteItem | null> {
  const [r] = await db
    .select(cols)
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(shown(locale), eq(quotes.id, id)))
    .limit(1);
  return r ? plain(r) : null;
}

/** Same author first, then the same topic, newest first; never the quote itself. */
export async function relatedQuotes(locale: Locale, q: QuoteItem, limit = 10): Promise<QuoteItem[]> {
  const rows = await db
    .select(cols)
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(shown(locale), ne(quotes.id, q.id), or(eq(quotes.author, q.author), q.categorySlug ? eq(categories.slug, q.categorySlug) : undefined)))
    .orderBy(sql`case when ${quotes.author} = ${q.author} then 0 else 1 end`, desc(quotes.createdAt))
    .limit(limit);
  return rows.map(plain);
}

/** The quote of the day: changes once a day, the same for everyone. */
export async function dailyQuote(locale: Locale): Promise<QuoteItem | null> {
  const [{ n }] = await db.execute<{ n: number }>(sql`select count(*)::int as n from ${quotes} where ${quotes.status} = 'published' and ${quotes.locale} = ${locale}`);
  if (!n) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  const [r] = await db
    .select(cols)
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(shown(locale))
    .orderBy(asc(quotes.createdAt), asc(quotes.id))
    .offset(day % n)
    .limit(1);
  return r ? plain(r) : null;
}

/** Authors with the most quotes, for the filter list. */
export async function quoteAuthors(locale: Locale, limit = 12) {
  return db
    .select({ author: quotes.author, n: sql<number>`count(*)::int` })
    .from(quotes)
    .where(shown(locale))
    .groupBy(quotes.author)
    .orderBy(desc(sql`count(*)`), asc(quotes.author))
    .limit(limit);
}

export async function quoteTotals(locale: Locale) {
  const [r] = await db
    .select({ quotes: sql<number>`count(*)::int`, authors: sql<number>`count(distinct ${quotes.author})::int` })
    .from(quotes)
    .where(shown(locale));
  return r ?? { quotes: 0, authors: 0 };
}

/** Which of these quotes the reader liked or saved. */
export async function viewerQuoteState(userId: string, ids: string[]) {
  if (ids.length === 0) return { liked: [] as string[], saved: [] as string[] };
  const [l, s] = await Promise.all([
    db.select({ id: quoteLikes.quoteId }).from(quoteLikes).where(and(eq(quoteLikes.userId, userId), inArray(quoteLikes.quoteId, ids))),
    db.select({ id: quoteSaves.quoteId }).from(quoteSaves).where(and(eq(quoteSaves.userId, userId), inArray(quoteSaves.quoteId, ids))),
  ]);
  return { liked: l.map((r) => r.id), saved: s.map((r) => r.id) };
}

/** Likes or unlikes, saves or unsaves. Returns the new state and the like count. */
export async function toggleQuote(userId: string, quoteId: string, action: "like" | "save", on: boolean) {
  const [exists] = await db.select({ id: quotes.id }).from(quotes).where(and(eq(quotes.id, quoteId), eq(quotes.status, "published"))).limit(1);
  if (!exists) return null;
  if (action === "like") {
    if (on) await db.insert(quoteLikes).values({ quoteId, userId }).onConflictDoNothing();
    else await db.delete(quoteLikes).where(and(eq(quoteLikes.quoteId, quoteId), eq(quoteLikes.userId, userId)));
  } else {
    if (on) await db.insert(quoteSaves).values({ quoteId, userId }).onConflictDoNothing();
    else await db.delete(quoteSaves).where(and(eq(quoteSaves.quoteId, quoteId), eq(quoteSaves.userId, userId)));
  }
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(quoteLikes).where(eq(quoteLikes.quoteId, quoteId));
  return { on, likes: n };
}

/** The reader's saved quotes, newest save first (any language). */
export async function savedQuotes(userId: string, limit = 12, offset = 0): Promise<QuoteItem[]> {
  const rows = await db
    .select(cols)
    .from(quoteSaves)
    .innerJoin(quotes, eq(quotes.id, quoteSaves.quoteId))
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(eq(quoteSaves.userId, userId), eq(quotes.status, "published")))
    .orderBy(desc(quoteSaves.createdAt), desc(quoteSaves.quoteId))
    .limit(limit)
    .offset(offset);
  return rows.map(plain);
}
