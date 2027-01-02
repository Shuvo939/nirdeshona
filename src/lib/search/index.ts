import "server-only";

import { and, desc, eq, gte, ilike, inArray, or, sql, type SQL, isNull } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { db } from "@/lib/db";
import { articles, categories, circulars, courses, documents, exams, forumGroups, forumThreads, notices, openings, sections, surveys, users } from "@/lib/db/schema";
import { studioText } from "@/lib/i18n/studios";
import { findTools } from "@/lib/tools/find";
import { letterPath, LETTERS } from "@/lib/tools/letters";
import { taskPath, TASKS } from "@/lib/tools/studios";
import { browseQuotes } from "@/lib/quotes/queries";
import { dhakaToday } from "@/lib/circulars/rules";
import { plainText } from "@/lib/docs/plain-text";
import { publishedHelp } from "@/lib/help";
import { findIct } from "@/lib/ict/find";
import { search as rankHelp } from "@/lib/help/search";
import { quotePath } from "@/lib/quotes/path";
import type { Locale } from "@/lib/i18n/config";

import { findByMeaning } from "@/lib/meaning";

import { guidePages } from "./guides";
import type { SearchScope } from "./scope";
import { likePattern, normalizeQuery, searchVariants, searchWords, stemOf } from "./variants";

export type SearchKind = "article" | "exam" | "document" | "category" | "course" | "post" | "group" | "circular" | "person" | "guide" | "help" | "tool" | "notice" | "survey" | "opening" | "quote";
/** The order results are grouped in. */
export const SEARCH_KINDS: SearchKind[] = ["category", "exam", "course", "article", "quote", "post", "group", "circular", "opening", "notice", "survey", "tool", "document", "person", "help", "guide"];
/** `lang` is the content's language: an English article can match a Bangla search (shown with a badge). */
export type SearchHit = { kind: SearchKind; id: string; title: string; snippet: string | null; path: string; lang: Locale };

/**
 * Every word of the query is somewhere in these columns, in any order ("ধারা সংবিধান" finds "সংবিধানের ৭ ধারা").
 * A Bangla word also matches without its ending (গেটের → গেট).
 */
function anyLike(cols: AnyPgColumn[], words: string[][]): SQL {
  return and(...words.map((forms) => or(...cols.flatMap((c) => forms.map((f) => ilike(c, likePattern(f)))))))!;
}
/** The words of a query, each in every spelling, with and without its ending. */
const formsOf = (q: string) => searchWords(q).map((w) => [...new Set([...searchVariants(w), ...searchVariants(stemOf(w))])]);
/** Titles that hold the whole query come first. */
const titleFirst = (cols: AnyPgColumn[], q: string) => desc(sql`(${sql.join(cols.map((c) => sql`coalesce(${or(...searchVariants(q).map((v) => ilike(c, likePattern(v))))}, false)`), sql` or `)})`);

/**
 * Site search across everything people can open: topics, open exams, published courses, blog posts,
 * members' posts, groups, published circulars, open positions, notices, open surveys, the free tools, documents, people, help-centre articles and the
 * documentation (public sections only). Anonymous posts never show their author.
 * The help articles and docs are ranked in memory with the help centre's own matcher (synonyms,
 * Bangla inflections), since they are a few dozen pages; the rest is ILIKE.
 * Plain ILIKE over a few thousand rows is fast enough at this size; when content grows,
 * swap in a pg_trgm index without changing callers.
 */
export async function search(rawQuery: string, locale: Locale, limitPerKind = 6): Promise<SearchHit[]> {
  const q = normalizeQuery(rawQuery);
  if (q.length < 2) return [];
  const v = formsOf(q);

  try {
    const [arts, exs, docs, cats, crs, help, guides] = await Promise.all([
      findArticles(v, q, locale, limitPerKind),
      db
        .select({ id: exams.id, title: exams.title, description: exams.description, slug: exams.slug, lang: exams.locale })
        .from(exams)
        .where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode), anyLike([exams.title, exams.description], v)))
        .orderBy(desc(sql`${exams.locale} = ${locale}`), titleFirst([exams.title], q))
        .limit(limitPerKind),
      db
        .select({ id: documents.id, titleBn: documents.titleBn, titleEn: documents.titleEn, dBn: documents.descriptionBn, dEn: documents.descriptionEn, category: categories.slug })
        .from(documents)
        .leftJoin(categories, eq(categories.id, documents.categoryId))
        .where(and(eq(documents.status, "published"), anyLike([documents.titleBn, documents.titleEn, documents.descriptionBn], v)))
        .limit(limitPerKind),
      db
        .select({ id: categories.id, nameBn: categories.nameBn, nameEn: categories.nameEn, dBn: categories.descriptionBn, dEn: categories.descriptionEn, slug: categories.slug, section: sections.slug })
        .from(categories)
        .innerJoin(sections, eq(sections.id, categories.sectionId))
        .where(and(eq(categories.isActive, true), eq(sections.isActive, true), anyLike([categories.nameBn, categories.nameEn], v)))
        .limit(limitPerKind),
      db
        .select({ id: courses.id, title: courses.title, subtitle: courses.subtitle, slug: courses.slug, lang: courses.locale })
        .from(courses)
        .where(and(eq(courses.status, "published"), anyLike([courses.title, courses.subtitle, courses.description], v)))
        .orderBy(desc(sql`${courses.locale} = ${locale}`), titleFirst([courses.title], q))
        .limit(limitPerKind),
      publishedHelp(locale).catch(() => []),
      guidePages(locale).catch(() => []),
    ]);
    const today = dhakaToday();
    const [posts, groups, circs, people, news, polls, jobs, sayings] = await Promise.all([
      findPosts(v, locale, limitPerKind),
      findGroups(v, locale, limitPerKind),
      db
        .select({ slug: circulars.slug, titleBn: circulars.titleBn, titleEn: circulars.titleEn, org: circulars.organization })
        .from(circulars)
        .where(and(eq(circulars.status, "published"), anyLike([circulars.titleBn, circulars.titleEn, circulars.organization, circulars.summary], v)))
        .orderBy(desc(circulars.createdAt))
        .limit(limitPerKind)
        .catch(() => []),
      // People by name or username (not banned). Only what their public profile already shows.
      db
        .select({ id: users.id, name: users.name, username: users.username })
        .from(users)
        .where(and(eq(users.banned, false), anyLike([users.name, users.username], v)))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ slug: notices.slug, titleBn: notices.titleBn, titleEn: notices.titleEn })
        .from(notices)
        .where(and(eq(notices.status, "published"), anyLike([notices.titleBn, notices.titleEn], v)))
        .orderBy(desc(notices.publishedAt))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ slug: surveys.slug, titleBn: surveys.titleBn, titleEn: surveys.titleEn })
        .from(surveys)
        .where(and(eq(surveys.status, "open"), or(isNull(surveys.closesOn), gte(surveys.closesOn, today)), anyLike([surveys.titleBn, surveys.titleEn], v)))
        .orderBy(desc(surveys.createdAt))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ slug: openings.slug, titleBn: openings.titleBn, titleEn: openings.titleEn, area: openings.area })
        .from(openings)
        .where(and(eq(openings.status, "open"), or(isNull(openings.applyUntil), gte(openings.applyUntil, today)), anyLike([openings.titleBn, openings.titleEn, openings.summaryBn, openings.summaryEn], v)))
        .orderBy(desc(openings.createdAt))
        .limit(limitPerKind)
        .catch(() => []),
      browseQuotes({ locale, sort: "popular", q, limit: limitPerKind, slips: "names" }).catch(() => []),
    ]);
    const ict = await findIct(q, locale, limitPerKind).catch(() => []);
    const helpHits = strong(rankHelp(q, help, limitPerKind));
    const guideHits = strong(rankHelp(q, guides, limitPerKind));

    const bn = locale === "bn";
    return [
      ...cats.map((c) => ({ kind: "category" as const, id: c.id, title: bn ? c.nameBn : c.nameEn, snippet: (bn ? c.dBn : c.dEn) ?? null, path: `/${c.section}/${c.slug}`, lang: locale })),
      ...arts,
      ...exs.map((e) => ({ kind: "exam" as const, id: e.id, title: e.title, snippet: e.description, path: `/exams/${e.slug}`, lang: e.lang as Locale })),
      ...docs.map((d) => ({ kind: "document" as const, id: d.id, title: bn ? d.titleBn : d.titleEn, snippet: (bn ? d.dBn : d.dEn) ?? null, path: d.category ? `/documents/${d.category}` : "/documents", lang: locale })),
      // HSC ICT by its name, chapters, lessons, labs and challenges.
      ...ict
        .filter((h) => !crs.some((c) => `/courses/${c.slug}` === h.path))
        .map((h) => ({ kind: "course" as const, ...h, lang: locale })),
      ...crs.map((c) => ({ kind: "course" as const, id: c.id, title: c.title, snippet: c.subtitle, path: `/courses/${c.slug}`, lang: c.lang as Locale })),
      ...sayings.map((x) => ({ kind: "quote" as const, id: x.id, title: `“${short(x.text, 90)}”`, snippet: x.author, path: quotePath(x.categorySlug, x.no), lang: x.locale as Locale })),
      ...posts,
      ...groups,
      ...circs.map((c) => ({ kind: "circular" as const, id: c.slug, title: (bn ? c.titleBn : (c.titleEn ?? c.titleBn)), snippet: c.org, path: `/circulars/${c.slug}`, lang: locale })),
      ...jobs.map((x) => ({ kind: "opening" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/work-with-us/${x.slug}`, lang: locale })),
      ...news.map((x) => ({ kind: "notice" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/notices/${x.slug}`, lang: locale })),
      ...polls.map((x) => ({ kind: "survey" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/surveys/${x.slug}`, lang: locale })),
      ...findToolHits(q, locale, limitPerKind),
      ...people.map((u) => ({ kind: "person" as const, id: u.id, title: u.name, snippet: u.username ? `@${u.username}` : null, path: `/u/${encodeURIComponent(u.username ?? u.id)}`, lang: locale })),
      ...helpHits.map((h) => ({ kind: "help" as const, id: h.id, title: h.title, snippet: h.summary ?? short(plainText(h.body)), path: `/help/${h.slug}`, lang: locale })),
      ...guideHits.map((g) => ({ kind: "guide" as const, id: g.id, title: g.title, snippet: g.summary ?? null, path: g.path, lang: locale })),
    ];
  } catch (err) {
    console.error("[search]", err instanceof Error ? err.message : err);
    return [];
  }
}

const AS: Record<string, SearchKind> = { lesson: "course", chapter: "exam", "ict-lab": "course", "ict-challenge": "course", rule: "course", answer: "help", page: "help" };
/** With this many found by their words, nobody needs to guess what was meant. */
export const ENOUGH = 5;

/** Things about the same as the question in other words, without what the words already found. */
export async function relatedHits(rawQuery: string, locale: Locale, had: readonly SearchHit[]): Promise<SearchHit[]> {
  const q = normalizeQuery(rawQuery);
  if (q.length < 3 || had.length >= ENOUGH) return [];
  const seen = new Set(had.map((h) => h.path));
  const near = await findByMeaning(q, { lang: locale, limit: 8 });
  return near
    .filter((n) => !seen.has(n.path) && seen.add(n.path))
    .slice(0, 5)
    .map((n) => ({ kind: AS[n.kind] ?? (n.kind as SearchKind), id: `${n.kind}:${n.ref}`, title: n.kind === "quote" ? `“${short(n.title, 90)}”` : (short(n.title, 120) ?? n.title), snippet: n.sub, path: n.path, lang: n.locale }));
}

/** Blog posts. */
async function findArticles(v: string[][], q: string, locale: Locale, limit: number): Promise<SearchHit[]> {
  const rows = await db
    .select({ id: articles.id, title: articles.title, excerpt: articles.excerpt, slug: articles.slug, section: sections.slug, category: categories.slug, lang: articles.locale })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.status, "published"), anyLike([articles.title, articles.excerpt, articles.body], v)))
    .orderBy(desc(sql`${articles.locale} = ${locale}`), titleFirst([articles.title], q), desc(articles.views))
    .limit(limit);
  return rows.map((a) => ({ kind: "article" as const, id: a.id, title: a.title, snippet: a.excerpt, path: `/${a.section}/${a.category ?? "general"}/${a.slug}`, lang: a.lang as Locale }));
}

/** Members' posts: their own and in groups (open groups only), the author's name with it. `inGroups`: only those in groups. */
async function findPosts(v: string[][], locale: Locale, limit: number, inGroups = false): Promise<SearchHit[]> {
  const bn = locale === "bn";
  const rows = await db
    .select({ id: forumThreads.id, body: forumThreads.body, anonymous: forumThreads.anonymous, lang: forumThreads.locale, author: users.name, gSlug: forumGroups.slug, gBn: forumGroups.nameBn, gEn: forumGroups.nameEn })
    .from(forumThreads)
    .innerJoin(users, eq(users.id, forumThreads.authorId))
    .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
    .where(and(eq(forumThreads.kind, "post"), isNull(forumThreads.deletedAt), inArray(forumThreads.status, ["open", "closed"]), inGroups ? eq(forumGroups.active, true) : or(isNull(forumThreads.groupId), eq(forumGroups.active, true)), anyLike([forumThreads.body], v)))
    .orderBy(desc(sql`${forumThreads.locale} = ${locale}`), desc(forumThreads.score), desc(forumThreads.lastActivityAt))
    .limit(limit)
    .catch(() => []);
  return rows.map((x) => ({
    kind: "post" as const,
    id: x.id,
    title: short(plainText(x.body), 90) ?? "",
    snippet: [x.anonymous ? (bn ? "নাম গোপন" : "Anonymous") : x.author, x.gSlug ? (bn ? x.gBn : x.gEn) : null].filter(Boolean).join(" · "),
    path: x.gSlug ? `/community/groups/${x.gSlug}/posts/${x.id}` : `/community/posts/${x.id}`,
    lang: x.lang as Locale,
  }));
}

async function findGroups(v: string[][], locale: Locale, limit: number): Promise<SearchHit[]> {
  const bn = locale === "bn";
  const rows = await db
    .select({ id: forumGroups.id, slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn, dBn: forumGroups.descriptionBn, dEn: forumGroups.descriptionEn, members: forumGroups.memberCount })
    .from(forumGroups)
    .where(and(eq(forumGroups.active, true), anyLike([forumGroups.nameBn, forumGroups.nameEn, forumGroups.descriptionBn, forumGroups.descriptionEn], v)))
    .orderBy(desc(forumGroups.memberCount))
    .limit(limit)
    .catch(() => []);
  return rows.map((g) => ({ kind: "group" as const, id: g.id, title: bn ? g.nameBn : g.nameEn, snippet: short((bn ? g.dBn : g.dEn) ?? "") ?? `${g.members}`, path: `/community/groups/${g.slug}`, lang: locale }));
}

/** The same search kept to one part of the community (`lib/search/scope.ts`): only its own queries run. */
export async function searchIn(scope: SearchScope, rawQuery: string, locale: Locale, limit = 20): Promise<SearchHit[]> {
  const q = normalizeQuery(rawQuery);
  if (q.length < 2) return [];
  const v = formsOf(q);
  try {
    const parts = scope === "groups" ? [findGroups(v, locale, limit), findPosts(v, locale, limit, true)] : [findPosts(v, locale, limit), findArticles(v, q, locale, limit)];
    return (await Promise.all(parts)).flat();
  } catch (err) {
    console.error("[search]", err instanceof Error ? err.message : err);
    return [];
  }
}

/** The free tools by what someone wants to do, in Bangla, English or Banglish (`lib/tools/find.ts`). */
export function findToolHits(q: string, locale: Locale, limit: number): SearchHit[] {
  const [T, other] = [studioText(locale), studioText(locale === "bn" ? "en" : "bn")];
  const items = TASKS.map((t) => ({ id: t.id, name: `${T.tasks[t.id].name} ${other.tasks[t.id].name}`, text: T.tasks[t.id].text, words: t.words }));
  const tasks = findTools(q, items, limit).map(({ id }) => ({ kind: "tool" as const, id, title: T.tasks[id].title, snippet: T.tasks[id].text, path: taskPath(id), lang: locale }));
  const letters = findTools(q, LETTERS.map((x) => ({ ...x, name: `${x.bn} ${x.en}`, text: "" })), 3).map((x) => ({ kind: "tool" as const, id: `letter:${x.key}`, title: x[locale], snippet: T.tasks["letters/write"].title, path: letterPath(x.key), lang: locale }));
  return [...tasks, ...letters].slice(0, limit);
}

const short = (t: string, n = 160) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t) || null;

/** Ranked help / guide pages without the weak tail: a page that only mentions the word in passing. */
function strong<T>(hits: { doc: T; score: number }[]): T[] {
  const top = hits[0]?.score ?? 0;
  return hits.filter((h) => h.score >= top * 0.3).map((h) => h.doc);
}
