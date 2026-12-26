import "server-only";

import { and, desc, eq, gte, ilike, inArray, or, sql, type SQL, isNull } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { db } from "@/lib/db";
import { articles, categories, circulars, courses, documents, exams, forumGroups, forumThreads, notices, openings, sections, surveys, tuitionPosts, tutorProfiles, users } from "@/lib/db/schema";
import { TOOL_KEYS, TOOL_SLUGS } from "@/lib/tools/slugs";
import { getDict } from "@/lib/i18n/dict";
import { dhakaToday } from "@/lib/circulars/rules";
import { plainText } from "@/lib/docs/plain-text";
import { publishedHelp } from "@/lib/help";
import { findIct } from "@/lib/ict/find";
import { search as rankHelp } from "@/lib/help/search";
import type { Locale } from "@/lib/i18n/config";

import { guidePages } from "./guides";
import { likePattern, normalizeQuery, searchVariants, searchWords, stemOf } from "./variants";

export type SearchKind = "article" | "exam" | "document" | "category" | "course" | "question" | "post" | "group" | "tutor" | "tuition" | "circular" | "person" | "guide" | "help" | "tool" | "notice" | "survey" | "opening";
/** The order results are grouped in. */
export const SEARCH_KINDS: SearchKind[] = ["category", "exam", "course", "article", "post", "question", "group", "tutor", "tuition", "circular", "opening", "notice", "survey", "tool", "document", "person", "help", "guide"];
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
 * members' posts (their own, in groups and by tutors), community questions, groups, verified tutors,
 * open tuition posts, published circulars, open positions, notices, open surveys, the free tools, documents, people, help-centre articles and the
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
    const [arts, exs, docs, cats, crs, qs, help, guides] = await Promise.all([
      db
        .select({ id: articles.id, title: articles.title, excerpt: articles.excerpt, slug: articles.slug, section: sections.slug, category: categories.slug, lang: articles.locale })
        .from(articles)
        .innerJoin(sections, eq(sections.id, articles.sectionId))
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .where(and(eq(articles.status, "published"), anyLike([articles.title, articles.excerpt, articles.body], v)))
        .orderBy(desc(sql`${articles.locale} = ${locale}`), titleFirst([articles.title], q), desc(articles.views))
        .limit(limitPerKind),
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
      db
        .select({ id: forumThreads.id, title: forumThreads.title, body: forumThreads.body, lang: forumThreads.locale })
        .from(forumThreads)
        .where(
          and(
            eq(forumThreads.kind, "question"),
            isNull(forumThreads.groupId),
            isNull(forumThreads.deletedAt),
            inArray(forumThreads.status, ["open", "closed"]),
            anyLike([forumThreads.title, forumThreads.body], v),
          ),
        )
        .orderBy(desc(sql`${forumThreads.locale} = ${locale}`), desc(forumThreads.score), desc(forumThreads.lastActivityAt))
        .limit(limitPerKind),
      publishedHelp(locale).catch(() => []),
      guidePages(locale).catch(() => []),
    ]);
    const today = dhakaToday();
    const [posts, groups, tutors, tuitions, circs, people, news, polls, jobs] = await Promise.all([
      // Members' posts: their own and in groups (open groups only), the author's name with it.
      db
        .select({ id: forumThreads.id, body: forumThreads.body, anonymous: forumThreads.anonymous, lang: forumThreads.locale, author: users.name, gSlug: forumGroups.slug, gBn: forumGroups.nameBn, gEn: forumGroups.nameEn, tutor: sql<boolean>`exists (select 1 from ${tutorProfiles} tp where tp.user_id = ${forumThreads.authorId} and tp.status = 'verified')` })
        .from(forumThreads)
        .innerJoin(users, eq(users.id, forumThreads.authorId))
        .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
        .where(and(eq(forumThreads.kind, "post"), isNull(forumThreads.deletedAt), inArray(forumThreads.status, ["open", "closed"]), or(isNull(forumThreads.groupId), eq(forumGroups.active, true)), anyLike([forumThreads.body], v)))
        .orderBy(desc(sql`${forumThreads.locale} = ${locale}`), desc(forumThreads.score), desc(forumThreads.lastActivityAt))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ id: forumGroups.id, slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn, dBn: forumGroups.descriptionBn, dEn: forumGroups.descriptionEn, members: forumGroups.memberCount })
        .from(forumGroups)
        .where(and(eq(forumGroups.active, true), anyLike([forumGroups.nameBn, forumGroups.nameEn, forumGroups.descriptionBn, forumGroups.descriptionEn], v)))
        .orderBy(desc(forumGroups.memberCount))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ code: tutorProfiles.code, headline: tutorProfiles.headline, subjects: tutorProfiles.subjects, name: users.name })
        .from(tutorProfiles)
        .innerJoin(users, eq(users.id, tutorProfiles.userId))
        .where(and(eq(tutorProfiles.status, "verified"), eq(users.banned, false), or(anyLike([users.name, tutorProfiles.headline, tutorProfiles.about, tutorProfiles.areas, tutorProfiles.education], v), sql`array_to_string(${tutorProfiles.subjects}, ' ') ilike ${likePattern(q)}`, ilike(tutorProfiles.code, q))))
        .orderBy(desc(tutorProfiles.ratingCount), desc(tutorProfiles.views))
        .limit(limitPerKind)
        .catch(() => []),
      db
        .select({ id: tuitionPosts.id, subjects: tuitionPosts.subjects, area: tuitionPosts.area, salary: tuitionPosts.salary, req: tuitionPosts.requirements })
        .from(tuitionPosts)
        .where(and(eq(tuitionPosts.status, "open"), or(anyLike([tuitionPosts.requirements, tuitionPosts.area], v), sql`array_to_string(${tuitionPosts.subjects}, ' ') ilike ${likePattern(q)}`)))
        .orderBy(desc(tuitionPosts.createdAt))
        .limit(limitPerKind)
        .catch(() => []),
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
    ]);
    const helpHits = strong(rankHelp(q, help, limitPerKind));
    const guideHits = strong(rankHelp(q, guides, limitPerKind));

    const bn = locale === "bn";
    return [
      ...cats.map((c) => ({ kind: "category" as const, id: c.id, title: bn ? c.nameBn : c.nameEn, snippet: (bn ? c.dBn : c.dEn) ?? null, path: `/${c.section}/${c.slug}`, lang: locale })),
      ...arts.map((a) => ({ kind: "article" as const, id: a.id, title: a.title, snippet: a.excerpt, path: `/${a.section}/${a.category ?? "general"}/${a.slug}`, lang: a.lang as Locale })),
      ...exs.map((e) => ({ kind: "exam" as const, id: e.id, title: e.title, snippet: e.description, path: `/exams/${e.slug}`, lang: e.lang as Locale })),
      ...docs.map((d) => ({ kind: "document" as const, id: d.id, title: bn ? d.titleBn : d.titleEn, snippet: (bn ? d.dBn : d.dEn) ?? null, path: d.category ? `/documents/${d.category}` : "/documents", lang: locale })),
      // The HSC ICT course is code-defined (no `courses` row): matched by name, chapter or lesson title.
      ...findIct(q, locale, limitPerKind)
        .filter((h) => !crs.some((c) => `/courses/${c.slug}` === h.path))
        .map((h) => ({ kind: "course" as const, ...h, lang: locale })),
      ...crs.map((c) => ({ kind: "course" as const, id: c.id, title: c.title, snippet: c.subtitle, path: `/courses/${c.slug}`, lang: c.lang as Locale })),
      ...posts.map((x) => ({
        kind: "post" as const,
        id: x.id,
        title: short(plainText(x.body), 90) ?? "",
        snippet: [x.anonymous ? (bn ? "নাম গোপন" : "Anonymous") : x.author, !x.anonymous && x.tutor ? (bn ? "টিউটর" : "Tutor") : null, x.gSlug ? (bn ? x.gBn : x.gEn) : null].filter(Boolean).join(" · "),
        path: x.gSlug ? `/community/groups/${x.gSlug}/posts/${x.id}` : `/community/posts/${x.id}`,
        lang: x.lang as Locale,
      })),
      ...groups.map((g) => ({ kind: "group" as const, id: g.id, title: bn ? g.nameBn : g.nameEn, snippet: short((bn ? g.dBn : g.dEn) ?? "") ?? `${g.members}`, path: `/community/groups/${g.slug}`, lang: locale })),
      ...tutors.map((x) => ({ kind: "tutor" as const, id: x.code, title: x.name, snippet: [x.headline, x.subjects.slice(0, 4).join(", ")].filter(Boolean).join(" · "), path: `/tutors/${x.code}`, lang: locale })),
      ...tuitions.map((x) => ({ kind: "tuition" as const, id: x.id, title: x.subjects.join(", ") || (bn ? "টিউশন" : "Tuition"), snippet: [x.area, `৳${x.salary.toLocaleString(bn ? "bn-BD" : "en-US")}`, short(x.req, 80)].filter(Boolean).join(" · "), path: `/tuition/${x.id}`, lang: locale })),
      ...circs.map((c) => ({ kind: "circular" as const, id: c.slug, title: (bn ? c.titleBn : (c.titleEn ?? c.titleBn)), snippet: c.org, path: `/circulars/${c.slug}`, lang: locale })),
      ...jobs.map((x) => ({ kind: "opening" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/work-with-us/${x.slug}`, lang: locale })),
      ...news.map((x) => ({ kind: "notice" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/notices/${x.slug}`, lang: locale })),
      ...polls.map((x) => ({ kind: "survey" as const, id: x.slug, title: (bn ? x.titleBn : x.titleEn) || x.titleBn, snippet: null, path: `/surveys/${x.slug}`, lang: locale })),
      ...findTools(q, locale, limitPerKind),
      ...people.map((u) => ({ kind: "person" as const, id: u.id, title: u.name, snippet: u.username ? `@${u.username}` : null, path: `/u/${encodeURIComponent(u.username ?? u.id)}`, lang: locale })),
      ...qs.map((x) => ({ kind: "question" as const, id: x.id, title: x.title ?? "", snippet: short(plainText(x.body)), path: `/community/questions/${x.id}`, lang: x.lang as Locale })),
      ...helpHits.map((h) => ({ kind: "help" as const, id: h.id, title: h.title, snippet: h.summary ?? short(plainText(h.body)), path: `/help/${h.slug}`, lang: locale })),
      ...guideHits.map((g) => ({ kind: "guide" as const, id: g.id, title: g.title, snippet: g.summary ?? null, path: g.path, lang: locale })),
    ];
  } catch (err) {
    console.error("[search]", err instanceof Error ? err.message : err);
    return [];
  }
}

const CALCULATORS = new Set<string>(["gpa", "cgpa", "age", "percent", "land", "amount"]);
/** The free tools by name, in either language ("age calculator" also finds বয়স). */
function findTools(q: string, locale: Locale, limit: number): SearchHit[] {
  const words = formsOf(q).map((f) => f.map((x) => x.normalize("NFC").toLowerCase()));
  const [bn, en] = [getDict("bn").tools, getDict("en").tools];
  return TOOL_SLUGS.map((slug) => ({ slug, key: TOOL_KEYS[slug] })).filter((t) => {
    const text = [bn[t.key], en[t.key]].map((x) => `${x.title} ${x.short} ${x.text}`).join(" ").concat(CALCULATORS.has(t.key) ? " হিসাব ক্যালকুলেটর calculator" : "").normalize("NFC").toLowerCase();
    return words.every((forms) => forms.some((f) => text.includes(f)));
  })
    .slice(0, limit)
    .map((t) => ({ kind: "tool" as const, id: t.slug, title: (locale === "bn" ? bn : en)[t.key].title, snippet: (locale === "bn" ? bn : en)[t.key].text, path: `/tools/${t.slug}`, lang: locale }));
}

const short = (t: string, n = 160) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t) || null;

/** Ranked help / guide pages without the weak tail: a page that only mentions the word in passing. */
function strong<T>(hits: { doc: T; score: number }[]): T[] {
  const top = hits[0]?.score ?? 0;
  return hits.filter((h) => h.score >= top * 0.3).map((h) => h.doc);
}
