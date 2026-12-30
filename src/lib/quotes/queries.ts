import "server-only";

import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, quoteAuthorFollows, quoteAuthors as people, quoteLikes, quoteSaves, quotes, quoteTags, users } from "@/lib/db/schema";
import type { Reaction } from "@/lib/community/reaction-kinds";
import { seasonOf } from "@/lib/feed/season";
import type { Locale } from "@/lib/i18n/config";
import { memo } from "@/lib/memo";
import { likePattern, searchVariants, searchWords, stemOf } from "@/lib/search/variants";

import { fuzzyIds, wordKeys } from "./fuzzy";
import { apart } from "./order";
import { isQuoteNo, quotePath } from "./path";
import { QUIET_SLUGS } from "./quiet";

/*
 * Reads and toggles for the quotes (বাণী) section: browsing with filters, one quote with its
 * neighbours, likes and saves, and the people who said them. Published quotes of both languages are shown,
 * the page's own language first; an author is named in the page's language when that name is known.
 */

/** "mix": the best ones more often, in another order each day (lib/feed/priority-rules.ts). */
export type QuoteSort = "latest" | "popular" | "random" | "mix";

export type QuoteItem = {
  /** Nothing is learned from it (lib/quotes/quiet.ts). */
  quiet: boolean;
  id: string;
  /** The 16 digits in its address. */
  no: number;
  text: string;
  author: string;
  /** The author's page; null while a quote isn't tied to one. */
  authorSlug: string | null;
  source: string | null;
  sourceState: "checked" | "unsure";
  locale: string;
  createdAt: string;
  categorySlug: string | null;
  categoryNameBn: string | null;
  categoryNameEn: string | null;
  likes: number;
};

/** Slugs as SQL text; ours, never the reader's. */
const QUIET = sql.join(QUIET_SLUGS.map((s) => sql`${s}`), sql`, `);
export const quietOf = sql<boolean>`(coalesce(${categories.slug}, '') in (${QUIET}) or ${quotes.tags} && array[${QUIET}]::text[] or coalesce(${people.quiet}, false))`;
const likesOf = sql<number>`(select count(*)::int from quote_likes ql where ql.quote_id = ${quotes.id})`;

/** The quote's priority (lib/feed/priority.ts), staff's own choice first. */
const priorityOf = sql<number>`(select case fp.pin when 'top' then 1000 when 'bottom' then 0 else fp.score end from feed_priority fp where fp.item_id = 's:' || ${quotes.id})`;
/** Subjects this day or hour clearly asks for, as SQL text. */
function todays(now = Date.now()) {
  const list = Object.entries(seasonOf(now)).filter(([, v]) => v >= 1.5).map(([k]) => sql`${k}`);
  return list.length ? sql`(case when ${quotes.tags} && array[${sql.join(list, sql`, `)}]::text[] then 2 else 1 end)` : sql`1`;
}

const nameIn = (locale: string) => (locale === "en" ? sql<string>`coalesce(nullif(${people.nameEn}, ''), ${quotes.author})` : sql<string>`coalesce(nullif(${people.nameBn}, ''), ${quotes.author})`);

export const cols = (locale: string) => ({
  id: quotes.id,
  no: quotes.no,
  text: quotes.text,
  author: nameIn(locale),
  authorSlug: people.slug,
  source: quotes.source,
  sourceState: quotes.sourceState,
  locale: quotes.locale,
  createdAt: quotes.createdAt,
  categorySlug: categories.slug,
  categoryNameBn: categories.nameBn,
  categoryNameEn: categories.nameEn,
  likes: likesOf,
  quiet: quietOf,
});

/** What only a quote's own page shows. */
export type QuoteMore = {
  authorId: string | null;
  context: string | null;
  meaning: string | null;
  original: string | null;
  translator: string | null;
  tags: { slug: string; bn: string; en: string }[];
  shareImage: string | null;
  /** The page the words were found on. */
  checkedUrl: string | null;
};

type Row = Omit<QuoteItem, "createdAt"> & { createdAt: Date };
export const plain = (r: Row): QuoteItem => ({ ...r, createdAt: r.createdAt.toISOString() });

export const shown = eq(quotes.status, "published");
/** The page's own language first. */
const ownFirst = (locale: string) => sql`case when ${quotes.locale} = ${locale} then 0 else 1 end`;

export const base = (locale: string) =>
  db
    .select(cols(locale))
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .$dynamic();

/** Every word of the search somewhere in the quote, its author's names or its source, whatever the ending. */
const holds = (q: string) =>
  and(
    ...searchWords(q).map((w) =>
      or(...[...new Set([...searchVariants(w), ...searchVariants(stemOf(w))])].flatMap((f) => [quotes.text, quotes.author, quotes.source, people.nameBn, people.nameEn].map((c) => ilike(c, likePattern(f))))),
    ),
  );

/** The words of every quote, for a search with a slip in it. Read only when a search finds nothing. */
const fuzzyRows = () =>
  memo("quotes:words", 5 * 60_000, async () => {
    const rows = await db
      .select({ id: quotes.id, text: quotes.text, author: quotes.author, source: quotes.source, bn: people.nameBn, en: people.nameEn, also: people.aliases })
      .from(quotes)
      .leftJoin(people, eq(people.id, quotes.authorId))
      .where(shown)
      .limit(5000);
    return rows.map((r) => {
      const names = [r.author, r.bn, r.en, ...(r.also ?? [])].filter(Boolean).join(" ");
      return { id: r.id, names: [...new Set(wordKeys(names))], words: [...new Set(wordKeys(`${names} ${r.source ?? ""} ${r.text}`))] };
    });
  });

/** These quotes, in this order. */
export async function quotesByIds(locale: Locale, ids: string[]): Promise<QuoteItem[]> {
  if (!ids.length) return [];
  const by = new Map((await base(locale).where(and(shown, inArray(quotes.id, ids)))).map((r) => [r.id, plain(r)]));
  return ids.map((id) => by.get(id)).filter((x): x is QuoteItem => !!x);
}

export async function browseQuotes(opts: {
  locale: Locale;
  sort: QuoteSort;
  categorySlug?: string;
  /** An author's address, or a name as older links have it. */
  author?: string;
  tag?: string;
  /** Only quotes written in this language. */
  lang?: Locale;
  q?: string;
  /** What a slip of spelling is looked for in: everything, or only names (the site's own search). */
  slips?: "all" | "names";
  /** Keeps the random order stable while the reader pages through it. */
  seed?: string;
  limit: number;
  offset?: number;
}): Promise<QuoteItem[]> {
  const where = and(
    shown,
    opts.lang ? eq(quotes.locale, opts.lang) : undefined,
    opts.tag ? sql`${opts.tag} = any(${quotes.tags})` : undefined,
    opts.categorySlug ? eq(categories.slug, opts.categorySlug) : undefined,
    opts.author ? or(eq(people.slug, opts.author), eq(quotes.author, opts.author), eq(people.nameBn, opts.author), eq(people.nameEn, opts.author)) : undefined,
    opts.q ? holds(opts.q) : undefined,
  );
  const order =
    opts.sort === "popular"
      ? [sql`${priorityOf} desc nulls last`, desc(likesOf), desc(quotes.id)]
      : opts.sort === "mix"
        ? [sql`power(least(100, coalesce(${priorityOf}, 40)) / 50.0, 1.2) * ${todays()} * (0.5 + ('x' || substr(md5(${quotes.id}::text || ${opts.seed ?? "nd"}), 1, 8))::bit(32)::bigint / 4294967295.0) desc`, desc(quotes.id)]
      : opts.sort === "random"
        ? [sql`md5(${quotes.id}::text || ${opts.seed ?? "nd"})`]
        : [desc(quotes.createdAt), desc(quotes.id)];
  const rows = await base(opts.locale)
    .where(where)
    .orderBy(ownFirst(opts.locale), ...order)
    .limit(opts.limit)
    .offset(opts.offset ?? 0);
  // Nothing as typed: a letter or two may be wrong. Only for a search of all quotes, not inside a filter.
  if (!rows.length && opts.q && !opts.offset && !opts.categorySlug && !opts.author && !opts.tag && !opts.lang) {
    const all = await fuzzyRows();
    return quotesByIds(opts.locale, fuzzyIds(opts.q, opts.slips === "names" ? all.map((r) => ({ id: r.id, words: r.names })) : all, Math.min(opts.limit, 12)));
  }
  const items = rows.map(plain);
  // The one past the page only says that there is more: it keeps its place, so paging repeats nothing.
  return opts.sort === "mix" ? [...apart(items.slice(0, opts.limit - 1), (q) => q.author, (q) => q.categorySlug ?? undefined), ...items.slice(opts.limit - 1)] : items;
}

/** One published quote by its number, or by the id older links have. */
export async function getQuote(locale: Locale, id: string): Promise<(QuoteItem & QuoteMore) | null> {
  const [r] = await db
    .select({
      ...cols(locale),
      authorId: quotes.authorId,
      context: quotes.context,
      meaning: quotes.meaning,
      original: quotes.original,
      translator: quotes.translator,
      shareImage: quotes.shareImage,
      checkedUrl: sql<string | null>`case when ${quotes.sourceState} = 'checked' then ${quotes.checkedUrl} end`,
      tags: sql<QuoteMore["tags"]>`coalesce((select json_agg(json_build_object('slug', t.slug, 'bn', t.name_bn, 'en', t.name_en) order by t.name_en) from quote_tags t where t.slug = any(${quotes.tags})), '[]'::json)`,
    })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .where(and(shown, isQuoteNo(id) ? eq(quotes.no, Number(id)) : eq(quotes.id, id)))
    .limit(1);
  return r ? { ...r, createdAt: r.createdAt.toISOString() } : null;
}

/** Same author first, then the same topic, the page's language first; never the quote itself. */
export async function relatedQuotes(locale: Locale, q: QuoteItem & Pick<QuoteMore, "authorId">, limit = 10): Promise<QuoteItem[]> {
  const same = q.authorId ? eq(quotes.authorId, q.authorId) : eq(quotes.author, q.author);
  const rows = await base(locale)
    .where(and(shown, ne(quotes.id, q.id), or(same, q.categorySlug ? eq(categories.slug, q.categorySlug) : undefined)))
    .orderBy(sql`case when ${same} then 0 else 1 end`, ownFirst(locale), sql`${priorityOf} desc nulls last`, desc(quotes.createdAt))
    .limit(limit);
  return rows.map(plain);
}

/** An author in a list. `other`: every other spelling, so a search finds them by any. */
export type AuthorRow = { slug: string; author: string; other: string; photo: string | null; n: number };

/** Authors with the most quotes first. */
export async function quoteAuthors(locale: Locale, limit = 12): Promise<AuthorRow[]> {
  const name = locale === "en" ? sql<string>`coalesce(nullif(${people.nameEn}, ''), ${people.nameBn})` : sql<string>`coalesce(nullif(${people.nameBn}, ''), ${people.nameEn})`;
  return db
    .select({ slug: people.slug, author: name, other: sql<string>`concat_ws(' ', ${people.nameBn}, ${people.nameEn}, array_to_string(${people.aliases}, ' '))`, photo: people.photoUrl, n: sql<number>`count(${quotes.id})::int` })
    .from(people)
    .innerJoin(quotes, and(eq(quotes.authorId, people.id), shown))
    .groupBy(people.id)
    .orderBy(desc(sql`count(${quotes.id})`), asc(name))
    .limit(limit);
}

export type Author = typeof people.$inferSelect & { quotes: number; followers: number };

/** One author by address; `moved` when two spellings became one. */
export async function getAuthor(slug: string): Promise<{ author: Author } | { moved: string } | null> {
  const [a] = await db
    // The table is spelled out: with one table drizzle writes a bare "id", which would mean the inner row.
    .select({
      a: people,
      n: sql<number>`(select count(*)::int from quotes q where q.author_id = quote_authors.id and q.status = 'published')`,
      f: sql<number>`(select count(*)::int from quote_author_follows f where f.author_id = quote_authors.id)`,
    })
    .from(people)
    .where(eq(people.slug, slug))
    .limit(1);
  if (!a) return null;
  if (a.a.mergedInto) {
    const [to] = await db.select({ slug: people.slug }).from(people).where(eq(people.id, a.a.mergedInto)).limit(1);
    return to ? { moved: to.slug } : null;
  }
  return { author: { ...a.a, quotes: a.n, followers: a.f } };
}

/** Authors with a birth or death day on one of these days ("MM-DD"), most quoted first. */
export async function authorsByDay(days: string[]) {
  return db
    .select({ slug: people.slug, nameBn: people.nameBn, nameEn: people.nameEn, photo: people.photoUrl, bornYear: people.bornYear, bornDay: people.bornDay, diedYear: people.diedYear, diedDay: people.diedDay })
    .from(people)
    .innerJoin(quotes, and(eq(quotes.authorId, people.id), shown))
    .where(or(inArray(people.bornDay, days), inArray(people.diedDay, days)))
    .groupBy(people.id)
    .orderBy(desc(sql`count(${quotes.id})`))
    .limit(24);
}

export async function followsAuthor(userId: string, slug: string): Promise<boolean> {
  const [r] = await db.select({ id: people.id }).from(quoteAuthorFollows).innerJoin(people, eq(people.id, quoteAuthorFollows.authorId)).where(and(eq(quoteAuthorFollows.userId, userId), eq(people.slug, slug))).limit(1);
  return !!r;
}

/** Follows or unfollows; the number of followers after it, or null for an unknown author. */
export async function followAuthor(userId: string, slug: string, on: boolean): Promise<number | null> {
  const [a] = await db.select({ id: people.id }).from(people).where(eq(people.slug, slug)).limit(1);
  if (!a) return null;
  if (on) await db.insert(quoteAuthorFollows).values({ authorId: a.id, userId }).onConflictDoNothing();
  else await db.delete(quoteAuthorFollows).where(and(eq(quoteAuthorFollows.authorId, a.id), eq(quoteAuthorFollows.userId, userId)));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(quoteAuthorFollows).where(eq(quoteAuthorFollows.authorId, a.id));
  return n;
}

/** Quotes with a checked source for "Whose words?" (lib/quotes/quiz.ts), the page's language first. */
export async function quizPool(locale: Locale, limit = 160) {
  return db
    .select({ id: quotes.id, no: quotes.no, text: quotes.text, author: nameIn(locale), authorSlug: people.slug, source: quotes.source, categorySlug: categories.slug, locale: quotes.locale })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .innerJoin(people, eq(people.id, quotes.authorId))
    .where(and(shown, eq(quotes.sourceState, "checked")))
    .orderBy(ownFirst(locale), sql`random()`)
    .limit(limit);
}

/** Which of these quotes the reader liked or saved. */
export async function viewerQuoteState(userId: string, ids: string[]) {
  if (ids.length === 0) return { liked: [] as string[], saved: [] as string[], mine: {} as Record<string, Reaction> };
  const [l, s] = await Promise.all([
    db.select({ id: quoteLikes.quoteId, kind: quoteLikes.kind }).from(quoteLikes).where(and(eq(quoteLikes.userId, userId), inArray(quoteLikes.quoteId, ids))),
    db.select({ id: quoteSaves.quoteId }).from(quoteSaves).where(and(eq(quoteSaves.userId, userId), inArray(quoteSaves.quoteId, ids))),
  ]);
  return { liked: l.map((r) => r.id), saved: s.map((r) => r.id), mine: Object.fromEntries(l.map((r) => [r.id, r.kind as Reaction])) };
}

/** Likes or unlikes, saves or unsaves. Returns the new state and the like count. */
export async function toggleQuote(userId: string, quoteId: string, action: "like" | "save", on: boolean, kind: Reaction = "like") {
  if (!(await quoteShown(quoteId))) return null;
  if (action === "like") {
    if (on) await db.insert(quoteLikes).values({ quoteId, userId, kind }).onConflictDoUpdate({ target: [quoteLikes.quoteId, quoteLikes.userId], set: { kind } });
    else await db.delete(quoteLikes).where(and(eq(quoteLikes.quoteId, quoteId), eq(quoteLikes.userId, userId)));
  } else {
    if (on) await db.insert(quoteSaves).values({ quoteId, userId }).onConflictDoNothing();
    else await db.delete(quoteSaves).where(and(eq(quoteSaves.quoteId, quoteId), eq(quoteSaves.userId, userId)));
  }
  const counts = await quoteReactions(quoteId);
  return { on, likes: Object.values(counts).reduce((a, n) => a + n, 0), counts };
}

/** Is this quote public? */
export async function quoteShown(id: string): Promise<boolean> {
  return (await db.select({ id: quotes.id }).from(quotes).where(and(shown, eq(quotes.id, id))).limit(1)).length > 0;
}

/** How many of each reaction a quote has (only the kinds that were used). */
export async function quoteReactions(quoteId: string): Promise<Partial<Record<Reaction, number>>> {
  const rows = await db.select({ kind: quoteLikes.kind, n: sql<number>`count(*)::int` }).from(quoteLikes).where(eq(quoteLikes.quoteId, quoteId)).groupBy(quoteLikes.kind);
  return Object.fromEntries(rows.map((r) => [r.kind, r.n]));
}

/** Who reacted, newest first (for the "who reacted" sheet). */
export async function quoteReactors(quoteId: string, limit = 200) {
  const rows = await db
    .select({ id: users.id, name: users.name, image: users.image, role: users.role, username: users.username, kind: quoteLikes.kind })
    .from(quoteLikes)
    .innerJoin(users, eq(users.id, quoteLikes.userId))
    .where(and(eq(quoteLikes.quoteId, quoteId), eq(users.banned, false)))
    .orderBy(desc(quoteLikes.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, kind: r.kind as Reaction }));
}

/** The reader's saved quotes, newest save first (any language). */
export async function savedQuotes(userId: string, limit = 12, offset = 0, locale: string = "bn"): Promise<QuoteItem[]> {
  const rows = await db
    .select(cols(locale))
    .from(quoteSaves)
    .innerJoin(quotes, eq(quotes.id, quoteSaves.quoteId))
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .leftJoin(people, eq(people.id, quotes.authorId))
    .where(and(eq(quoteSaves.userId, userId), eq(quotes.status, "published")))
    .orderBy(desc(quoteSaves.createdAt), desc(quoteSaves.quoteId))
    .limit(limit)
    .offset(offset);
  return rows.map(plain);
}

/** Every tag, named in the page's language. */
export async function quoteTagNames(locale: Locale) {
  return db.select({ slug: quoteTags.slug, name: locale === "en" ? quoteTags.nameEn : quoteTags.nameBn }).from(quoteTags).orderBy(asc(quoteTags.slug));
}

/** Published quotes, for the sitemap: how many, and a part of them (oldest first, so a new one changes only the last file). */
export const shownQuotes = async () => (await db.select({ n: count() }).from(quotes).where(shown))[0].n;
export async function quoteAddresses(offset: number, limit: number): Promise<{ path: string; locale: string; createdAt: Date }[]> {
  const rows = await db.select({ no: quotes.no, locale: quotes.locale, createdAt: quotes.createdAt, topic: categories.slug }).from(quotes).leftJoin(categories, eq(categories.id, quotes.categoryId)).where(shown).orderBy(asc(quotes.createdAt), asc(quotes.id)).offset(offset).limit(limit);
  return rows.map((r) => ({ path: quotePath(r.topic, r.no), locale: r.locale, createdAt: r.createdAt }));
}
/** Topics with a published quote. */
export const quoteTopics = async () => (await db.selectDistinct({ slug: categories.slug }).from(quotes).innerJoin(categories, eq(categories.id, quotes.categoryId)).where(shown)).map((r) => r.slug);

/** Authors with published quotes, for the sitemap. */
export async function authorAddresses() {
  return db.selectDistinct({ slug: people.slug, updatedAt: people.updatedAt }).from(people).innerJoin(quotes, and(eq(quotes.authorId, people.id), shown)).limit(5000);
}
