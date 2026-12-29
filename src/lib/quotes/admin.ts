import "server-only";

import { and, asc, desc, eq, gt, gte, ilike, inArray, isNotNull, isNull, ne, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, feedPriority, quoteAuthors as people, quoteDays, quotes, quoteTags, sections, users } from "@/lib/db/schema";
import { unused } from "@/lib/feed/priority-rules";
import type { Locale } from "@/lib/i18n/config";
import { likePattern } from "@/lib/search/variants";
import { restoreItem, trashItem } from "@/lib/trash";

import { authorKey, authorSlug } from "./authors";
import { dhakaToday } from "./days";
import { readQuoteCsv, type ImportRow } from "./import-rules";
import { authorFor, authorIndex } from "./link";
import { repeats } from "./repeats";
import { textKey } from "./text-key";

/* The staff side of quotes (/admin/quotes/*): authors, tags, CSV, repeats, planned days, sources, numbers. */

export const PER = 30;
const alive = isNull(quotes.trashedAt);

export type QuoteFilter = { q?: string; status?: string; source?: string; lang?: string; /** A topic's id, or "none". */ topic?: string; sent?: boolean; /** "best": highest priority first; otherwise the newest. */ order?: string };

/** One quote's priority with everything behind it. */
const prio = { score: feedPriority.score, start: feedPriority.start, reasons: feedPriority.reasons, byStaff: feedPriority.byStaff, pin: feedPriority.pin, people: feedPriority.people, used: feedPriority.used };
const onPrio = eq(feedPriority.itemId, sql`'s:' || ${quotes.id}`);
export type QuotePriority = { score: number; start: number; reasons: Record<string, number>; byStaff: boolean; pin: "top" | "bottom" | null; people: number; used: Record<string, number> };

export async function quoteList(f: QuoteFilter, page: number) {
  const like = f.q ? likePattern(f.q) : null;
  const where = and(
    alive,
    like ? or(ilike(quotes.text, like), ilike(quotes.author, like), ilike(quotes.source, like), ilike(people.nameBn, like), ilike(people.nameEn, like)) : undefined,
    f.status ? sql`${quotes.status}::text = ${f.status}` : ne(quotes.status, "archived"),
    f.source === "checked" || f.source === "unsure" ? eq(quotes.sourceState, f.source) : undefined,
    f.lang === "bn" || f.lang === "en" ? eq(quotes.locale, f.lang) : undefined,
    f.topic === "none" ? isNull(quotes.categoryId) : f.topic && /^[0-9a-f-]{36}$/.test(f.topic) ? eq(quotes.categoryId, f.topic) : undefined,
    f.sent ? isNotNull(quotes.submittedBy) : undefined,
  );
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ id: quotes.id, no: quotes.no, categoryId: quotes.categoryId, tags: quotes.tags, context: quotes.context, meaning: quotes.meaning, original: quotes.original, translator: quotes.translator, text: quotes.text, author: quotes.author, source: quotes.source, sourceState: quotes.sourceState, checkedUrl: quotes.checkedUrl, staffNote: quotes.staffNote, status: quotes.status, locale: quotes.locale, topic: categories.nameEn, slug: categories.slug, by: users.name, note: quotes.reviewNote, createdAt: quotes.createdAt, prio })
      .from(quotes)
      .leftJoin(feedPriority, onPrio)
      .leftJoin(categories, eq(categories.id, quotes.categoryId))
      .leftJoin(people, eq(people.id, quotes.authorId))
      .leftJoin(users, eq(users.id, quotes.submittedBy))
      .where(where)
      .orderBy(...(f.order === "best" ? [sql`${feedPriority.score} desc nulls last`] : f.order === "last" ? [sql`${feedPriority.score} asc nulls last`] : []), desc(quotes.createdAt), desc(quotes.id))
      .limit(PER)
      .offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(quotes).leftJoin(people, eq(people.id, quotes.authorId)).where(where),
  ]);
  return { rows, total: n };
}

/** How many quotes each status holds (the tabs above the list). */
export async function quoteStatusCounts(): Promise<Record<string, number>> {
  const rows = await db.select({ status: quotes.status, n: sql<number>`count(*)::int` }).from(quotes).where(alive).groupBy(quotes.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

export type QuoteChange = { to: "published" | "draft" | "archived" } | { topic: string | null } | { bin: boolean };

/** One change for one or many quotes. Ones members sent in and nobody has decided on are only decided one by one. */
export async function changeQuotes(ids: string[], c: QuoteChange, by: string): Promise<number> {
  if ("bin" in c) {
    let n = 0;
    for (const id of ids) if (await (c.bin ? trashItem("quote", id, by) : restoreItem("quote", id))) n++;
    return n;
  }
  const set = "to" in c ? { status: c.to } : { categoryId: c.topic };
  const done = await db.update(quotes).set(set).where(and(inArray(quotes.id, ids), ne(quotes.status, "review"), alive)).returning({ id: quotes.id });
  return done.length;
}

/* ------------------------------------------------------------------ authors */

const countOf = sql<number>`(select count(*)::int from quotes q where q.author_id = quote_authors.id and q.trashed_at is null)`;
export async function authorList(q: string | undefined, missing: string | undefined, page: number) {
  const like = q ? likePattern(q) : null;
  const gap: Record<string, SQL> = { photo: isNull(people.photoUrl), name: sql`(${people.nameBn} = '' or ${people.nameEn} = '')`, bio: sql`(coalesce(${people.bioBn}, '') = '' or coalesce(${people.bioEn}, '') = '')` };
  const where = and(isNull(people.mergedInto), like ? or(ilike(people.nameBn, like), ilike(people.nameEn, like), sql`array_to_string(${people.aliases}, ' ') ilike ${like}`) : undefined, missing ? gap[missing] : undefined);
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: people.id, slug: people.slug, nameBn: people.nameBn, nameEn: people.nameEn, photo: people.photoUrl, quiet: people.quiet, n: countOf }).from(people).where(where).orderBy(desc(countOf), asc(people.nameEn)).limit(PER).offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(people).where(where),
  ]);
  return { rows, total: n };
}

export const authorRow = async (id: string) => (await db.select().from(people).where(eq(people.id, id)).limit(1))[0] ?? null;

/** Everyone, for a choice of name. */
export const authorNames = () => db.select({ id: people.id, nameBn: people.nameBn, nameEn: people.nameEn }).from(people).where(isNull(people.mergedInto)).orderBy(asc(people.nameEn), asc(people.nameBn)).limit(5000);

export type AuthorInput = Pick<typeof people.$inferInsert, "nameBn" | "nameEn" | "aliases" | "bioBn" | "bioEn" | "bornYear" | "bornDay" | "diedYear" | "diedDay" | "photoUrl" | "photoCredit" | "quiet">;
/** The saved author's id; "taken" when another author already has one of these names. The address stays as it was. */
export async function saveAuthor(id: string | null, a: AuthorInput): Promise<string | "taken"> {
  const index = await authorIndex(db);
  for (const n of [a.nameBn, a.nameEn, ...(a.aliases ?? [])]) {
    const owner = n ? index.get(authorKey(n)) : undefined;
    if (owner && owner !== id) return "taken";
  }
  if (id) {
    await db.update(people).set({ ...a, updatedAt: new Date() }).where(eq(people.id, id));
    return id;
  }
  const base = authorSlug(a.nameEn ?? "") || `a-${Date.now().toString(36)}`;
  const [used] = await db.select({ id: people.id }).from(people).where(eq(people.slug, base)).limit(1);
  const [r] = await db.insert(people).values({ ...a, slug: used ? `${base}-${Date.now().toString(36).slice(-4)}` : base }).returning({ id: people.id });
  return r.id;
}

/** One person under two spellings: quotes and followers go to `into`, the old address leads there. */
export async function mergeAuthors(from: string, into: string): Promise<boolean> {
  if (from === into) return false;
  const [a, b] = await Promise.all([authorRow(from), authorRow(into)]);
  if (!a || !b || a.mergedInto || b.mergedInto) return false;
  const known = new Set([b.nameBn, b.nameEn].filter(Boolean).map(authorKey));
  const aliases = [...new Map([...b.aliases, a.nameBn, a.nameEn, ...a.aliases].filter((x) => x && !known.has(authorKey(x))).map((x) => [authorKey(x), x])).values()];
  await db.transaction(async (tx) => {
    await tx.update(quotes).set({ authorId: into }).where(eq(quotes.authorId, from));
    await tx.execute(sql`insert into quote_author_follows (author_id, user_id, created_at) select ${into}::uuid, user_id, created_at from quote_author_follows where author_id = ${from}::uuid on conflict do nothing`);
    await tx.update(people).set({ mergedInto: into, updatedAt: new Date() }).where(or(eq(people.id, from), eq(people.mergedInto, from)));
    await tx.update(people).set({ aliases, quiet: a.quiet || b.quiet, updatedAt: new Date() }).where(eq(people.id, into));
  });
  return true;
}

/* ------------------------------------------------------------------ tags */

export const tagList = () =>
  db.select({ slug: quoteTags.slug, nameBn: quoteTags.nameBn, nameEn: quoteTags.nameEn, n: sql<number>`(select count(*)::int from quotes q where quote_tags.slug = any(q.tags) and q.trashed_at is null)` }).from(quoteTags).orderBy(asc(quoteTags.nameEn));

export async function saveTag(t: { slug: string; nameBn: string; nameEn: string }) {
  await db.insert(quoteTags).values(t).onConflictDoUpdate({ target: quoteTags.slug, set: { nameBn: t.nameBn, nameEn: t.nameEn } });
}

/* ------------------------------------------------------------------ CSV */

export type Planned = ImportRow & { state: "new" | "same" | "error"; newAuthor: boolean; topicId: string | null; unknown: string[] };

/** What the file would do, row by row; nothing is written. */
export async function planImport(csv: string): Promise<{ rows: Planned[]; problem: string | null }> {
  const { rows, problem } = readQuoteCsv(csv);
  if (problem) return { rows: [], problem };
  const [index, have, topics, tags] = await Promise.all([
    authorIndex(db),
    db.select({ text: quotes.text }).from(quotes).where(and(alive, ne(quotes.status, "archived"))),
    db.select({ id: categories.id, slug: categories.slug, bn: categories.nameBn, en: categories.nameEn }).from(categories).innerJoin(sections, eq(sections.id, categories.sectionId)).where(eq(sections.slug, "quotes")),
    db.select({ slug: quoteTags.slug }).from(quoteTags),
  ]);
  const seen = new Set(have.map((q) => textKey(q.text)));
  const known = new Set(tags.map((t) => t.slug));
  return {
    problem: null,
    rows: rows.map((r) => {
      const key = textKey(r.text);
      const state = r.error ? "error" : seen.has(key) ? "same" : "new";
      if (state === "new") seen.add(key);
      const topic = r.topic ? topics.find((t) => [t.slug, t.en.toLowerCase(), t.bn].includes(r.topic!.toLowerCase())) : undefined;
      const unknown = [...(r.topic && !topic ? [r.topic] : []), ...r.tags.filter((t) => !known.has(t))];
      return { ...r, state, newAuthor: !index.has(authorKey(r.author)), topicId: topic?.id ?? null, tags: r.tags.filter((t) => known.has(t)), unknown };
    }),
  };
}

/** Adds the new ones, always as drafts: a person reads them before they are published. */
export async function runImport(csv: string, by: string): Promise<{ added: number; same: number; errors: number; problem: string | null }> {
  const plan = await planImport(csv);
  const index = await authorIndex(db);
  const fresh = plan.rows.filter((r) => r.state === "new");
  for (const r of fresh)
    await db.insert(quotes).values({
      text: r.text, author: r.author, authorId: await authorFor(db, r.author, r.locale, index), source: r.source, locale: r.locale, categoryId: r.topicId, tags: r.tags, status: "draft",
      sourceState: r.checked ? "checked" : "unsure", checkedUrl: r.checkedUrl, ...(r.checked && { checkedAt: new Date(), checkedBy: by }), context: r.context, meaning: r.meaning, original: r.original, translator: r.translator, staffNote: r.staffNote,
    });
  return { added: fresh.length, same: plan.rows.filter((r) => r.state === "same").length, errors: plan.rows.filter((r) => r.state === "error").length, problem: plan.problem };
}

/* ------------------------------------------------------------------ repeats */

export async function repeatedQuotes() {
  const rows = await db
    .select({ id: quotes.id, text: quotes.text, author: quotes.author, source: quotes.source, sourceState: quotes.sourceState, status: quotes.status, locale: quotes.locale, likes: sql<number>`(select count(*)::int from quote_likes l where l.quote_id = quotes.id)`, saves: sql<number>`(select count(*)::int from quote_saves l where l.quote_id = quotes.id)` })
    .from(quotes)
    .where(and(alive, ne(quotes.status, "archived")))
    .orderBy(desc(sql`${quotes.status} = 'published'`), asc(quotes.createdAt))
    .limit(5000);
  return repeats(rows).sort((a, b) => Number(b.same) - Number(a.same));
}

/** Keeps one of two: reactions, saves, collections, comments and past days go to it, the other one to the Trash. */
export async function mergeQuotes(drop: string, keep: string, by: string): Promise<boolean> {
  if (drop === keep) return false;
  const have = await db.select({ id: quotes.id }).from(quotes).where(and(alive, or(eq(quotes.id, drop), eq(quotes.id, keep))));
  if (have.length !== 2) return false;
  await db.transaction(async (tx) => {
    await tx.execute(sql`insert into quote_likes (quote_id, user_id, kind, created_at) select ${keep}::uuid, user_id, kind, created_at from quote_likes where quote_id = ${drop}::uuid on conflict do nothing`);
    await tx.execute(sql`insert into quote_saves (quote_id, user_id, created_at) select ${keep}::uuid, user_id, created_at from quote_saves where quote_id = ${drop}::uuid on conflict do nothing`);
    await tx.execute(sql`insert into quote_collection_items (collection_id, quote_id, created_at) select collection_id, ${keep}::uuid, created_at from quote_collection_items where quote_id = ${drop}::uuid on conflict do nothing`);
    await tx.execute(sql`update comments set quote_id = ${keep}::uuid where quote_id = ${drop}::uuid`);
    await tx.execute(sql`update quote_days set quote_id = ${keep}::uuid where quote_id = ${drop}::uuid`);
  });
  await trashItem("quote", drop, by);
  return true;
}

/* ------------------------------------------------------------------ days */

export async function plannedDays() {
  return db
    .select({ day: quoteDays.day, locale: quoteDays.locale, planned: quoteDays.planned, id: quotes.id, text: quotes.text, author: quotes.author })
    .from(quoteDays)
    .innerJoin(quotes, eq(quotes.id, quoteDays.quoteId))
    .where(gte(quoteDays.day, dhakaToday()))
    .orderBy(asc(quoteDays.day), asc(quoteDays.locale));
}

/** Only a published quote, only a day still to come. */
export async function planDay(day: string, locale: Locale, quoteId: string): Promise<"ok" | "past" | "unpublished"> {
  if (day <= dhakaToday()) return "past";
  const [q] = await db.select({ id: quotes.id }).from(quotes).where(and(eq(quotes.id, quoteId), eq(quotes.status, "published"))).limit(1);
  if (!q) return "unpublished";
  await db.insert(quoteDays).values({ day, locale, quoteId, planned: true }).onConflictDoUpdate({ target: [quoteDays.day, quoteDays.locale], set: { quoteId, planned: true } });
  return "ok";
}

/** The day goes back to the automatic turn. */
export async function unplanDay(day: string, locale: Locale) {
  await db.delete(quoteDays).where(and(eq(quoteDays.day, day), eq(quoteDays.locale, locale), gt(quoteDays.day, dhakaToday())));
}

/* ------------------------------------------------------------------ sources */

/** Not certain yet, published ones first; those somebody already wrote a note about come last. */
export async function sourceQueue(page: number, per = 10) {
  const where = and(alive, eq(quotes.sourceState, "unsure"), ne(quotes.status, "archived"));
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: quotes.id, text: quotes.text, author: quotes.author, source: quotes.source, status: quotes.status, checkedUrl: quotes.checkedUrl, staffNote: quotes.staffNote }).from(quotes).where(where).orderBy(asc(sql`${quotes.staffNote} is not null`), desc(sql`${quotes.status} = 'published'`), asc(quotes.createdAt)).limit(per).offset((page - 1) * per),
    db.select({ n: sql<number>`count(*)::int` }).from(quotes).where(where),
  ]);
  return { rows, total: n };
}

export async function decideSource(id: string, d: { checked: boolean; source: string | null; checkedUrl: string | null; staffNote: string | null }, by: string) {
  await db
    .update(quotes)
    .set({ source: d.source, checkedUrl: d.checkedUrl, staffNote: d.staffNote, shareImage: null, ...(d.checked ? { sourceState: "checked" as const, checkedAt: new Date(), checkedBy: by } : { sourceState: "unsure" as const }) })
    .where(eq(quotes.id, id));
}

/* ------------------------------------------------------------------ numbers */

export async function quoteNumbers() {
  const [[all], topics, top, authors] = await Promise.all([
    db.execute<Record<string, number>>(sql`
      select count(*) filter (where status = 'published')::int as published, count(*) filter (where status = 'draft')::int as drafts, count(*) filter (where status = 'review')::int as waiting,
        count(*) filter (where status = 'published' and source_state = 'checked')::int as checked, count(*) filter (where status = 'published' and locale = 'bn')::int as bn, count(*) filter (where status = 'published' and locale = 'en')::int as en,
        count(*) filter (where status = 'published' and category_id is null)::int as "noTopic", count(*) filter (where status = 'published' and cardinality(tags) = 0)::int as "noTags", count(*) filter (where status = 'published' and share_image is null)::int as "noPicture",
        (select count(*)::int from quote_likes) as reactions, (select count(*)::int from quote_saves) as saves, (select count(*)::int from quote_collections where trashed_at is null) as collections,
        (select count(*)::int from quote_author_follows) as follows, (select count(*)::int from notification_prefs where quote_hour is not null) as daily, (select count(*)::int from quotes s where s.submitted_by is not null) as sent
      from quotes where trashed_at is null`),
    db.select({ name: categories.nameEn, n: sql<number>`count(*)::int` }).from(quotes).leftJoin(categories, eq(categories.id, quotes.categoryId)).where(and(alive, eq(quotes.status, "published"))).groupBy(categories.nameEn).orderBy(desc(sql`count(*)`)),
    db.execute<{ id: string; text: string; author: string; slug: string | null; no: string; likes: number; saves: number }>(sql`
      select q.id, q.no, q.text, q.author, c.slug, l.n as likes, s.n as saves from quotes q left join categories c on c.id = q.category_id,
        lateral (select count(*)::int as n from quote_likes x where x.quote_id = q.id) l, lateral (select count(*)::int as n from quote_saves x where x.quote_id = q.id) s
      where q.status = 'published' and q.trashed_at is null and l.n + s.n > 0 order by l.n + 2 * s.n desc limit 10`),
    db.execute<{ id: string; bn: string; en: string; quotes: number; followers: number }>(sql`
      select a.id, a.name_bn as bn, a.name_en as en, (select count(*)::int from quotes q where q.author_id = a.id and q.status = 'published') as quotes, count(f.user_id)::int as followers
      from quote_authors a left join quote_author_follows f on f.author_id = a.id where a.merged_into is null group by a.id order by count(f.user_id) desc, 4 desc limit 10`),
  ]);
  return { all, topics, top: [...top], authors: [...authors] };
}

/** Less than this is chance, not readers. */
const CLEAR = 5;
export type Movement = "up" | "down" | "unused" | "fixed";
/** Quotes readers moved most from where they started, ones nobody uses, and ones staff placed. */
export async function quoteMovement(kind: Movement, limit = 40) {
  const step = sql`${feedPriority.score} - ${feedPriority.start}`;
  const rows = await db
    .select({ id: quotes.id, no: quotes.no, text: quotes.text, author: quotes.author, slug: categories.slug, prio })
    .from(feedPriority)
    .innerJoin(quotes, onPrio)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(alive, eq(quotes.status, "published"), kind === "fixed" ? or(isNotNull(feedPriority.pin), eq(feedPriority.byStaff, true)) : kind === "up" ? sql`${step} >= ${CLEAR}` : kind === "down" ? sql`${step} <= ${-CLEAR}` : sql`${feedPriority.people} >= 40`))
    .orderBy(kind === "up" ? sql`${step} desc` : kind === "down" ? sql`${step} asc` : asc(feedPriority.score))
    .limit(kind === "unused" ? 500 : limit);
  return kind === "unused" ? rows.filter((r) => unused(r.prio)).slice(0, limit) : rows;
}
