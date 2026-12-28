import "server-only";

import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { cache } from "react";

import { writtenBy } from "@/lib/blog/sql";
import { db } from "@/lib/db";
import {
  articles,
  bookmarks,
  categories,
  documents,
  examQuestions,
  questions,
  exams,
  levels,
  profiles,
  quotes,
  sections,
  subjects,
  users,
} from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { SHARED, shared } from "@/lib/shared-cache";

const DAY = 86_400;

/*
 * Read queries for public pages. Pages never build SQL themselves.
 * Every query degrades to an empty result if the database is unreachable, so a
 * database hiccup shows "nothing here yet" instead of a crashed page.
 */

async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error("[content]", err instanceof Error ? err.message : err);
    // Pages are cached (ISR): an empty fallback would be stored and served for minutes.
    // Failing instead keeps the last good copy (background refresh) or retries next request.
    if (process.env.NODE_ENV === "production") throw err;
    return fallback;
  }
}

// Sections and categories change only when staff edit them: shared by every visitor (lib/shared-cache).
const sharedSections = shared("sections:active", [SHARED.content], DAY, () =>
  db
    .select()
    .from(sections)
    .where(eq(sections.isActive, true))
    .orderBy(asc(sections.sort)),
);
export const getSections = cache(() =>
  safe([] as (typeof sections.$inferSelect)[], () => sharedSections()),
);

/**
 * What members pick as reading interests (onboarding) and get "for you" posts from. The old
 * knowledge sections live on as blog topics (Education, Wellbeing, Perspective, Legal) under the
 * same slugs, so saved interests keep working; the blog itself is one more topic.
 */
export type ReadingTopic = {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  kind: "knowledge";
  categoryId: string | null;
  path: string;
};
export const getReadingTopics = cache(() =>
  safe([] as ReadingTopic[], async () => {
    const all = await db.select().from(sections).orderBy(asc(sections.sort));
    const blog = all.find((x) => x.slug === "blog");
    const tops = blog
      ? await db
          .select({ id: categories.id, slug: categories.slug })
          .from(categories)
          .where(
            and(
              eq(categories.sectionId, blog.id),
              isNull(categories.parentId),
              eq(categories.isActive, true),
            ),
          )
      : [];
    const out: ReadingTopic[] = [];
    for (const x of all) {
      if (x.kind !== "knowledge") continue;
      const top = tops.find((c) => c.slug === x.slug);
      if (blog && top)
        out.push({
          id: blog.id,
          slug: x.slug,
          nameBn: x.nameBn,
          nameEn: x.nameEn,
          kind: "knowledge",
          categoryId: top.id,
          path: `/blog/${x.slug}`,
        });
      else if (x.isActive)
        out.push({
          id: x.id,
          slug: x.slug,
          nameBn: x.nameBn,
          nameEn: x.nameEn,
          kind: "knowledge",
          categoryId: null,
          path: `/${x.slug}`,
        });
    }
    return out;
  }),
);

const sharedSection = shared(
  "sections:one",
  [SHARED.content],
  DAY,
  async (slug: string) =>
    (await db.select().from(sections).where(eq(sections.slug, slug)))[0] ??
    null,
);
export const getSection = cache((slug: string) =>
  safe(null as typeof sections.$inferSelect | null, () => sharedSection(slug)),
);

const sharedCategories = shared(
  "categories:top",
  [SHARED.content],
  DAY,
  (sectionId: string) =>
    db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.sectionId, sectionId),
          eq(categories.isActive, true),
          isNull(categories.parentId),
        ),
      )
      .orderBy(asc(categories.sort)),
);
export const getCategories = cache((sectionId: string) =>
  safe([] as (typeof categories.$inferSelect)[], () =>
    sharedCategories(sectionId),
  ),
);

/** One category by id (a sub-category's parent), in the given section. */
export const getCategoryById = cache((sectionId: string, id: string) =>
  safe(
    null as typeof categories.$inferSelect | null,
    async () =>
      (
        await db
          .select()
          .from(categories)
          .where(
            and(eq(categories.sectionId, sectionId), eq(categories.id, id)),
          )
      )[0] ?? null,
  ),
);

/** A category's sub-categories (blog topics such as Education → SSC), in order. */
export const getSubcategories = cache((parentId: string) =>
  safe([] as (typeof categories.$inferSelect)[], () =>
    db
      .select()
      .from(categories)
      .where(
        and(eq(categories.parentId, parentId), eq(categories.isActive, true)),
      )
      .orderBy(asc(categories.sort), asc(categories.slug)),
  ),
);

/** Posts in a category or any of its sub-categories. */
export const inCategoryTree = (categoryId: string) =>
  sql`${articles.categoryId} in (select c.id from categories c where c.id = ${categoryId} or c.parent_id = ${categoryId})`;

export const getCategory = cache((sectionId: string, slug: string) =>
  safe(
    null as typeof categories.$inferSelect | null,
    async () =>
      (
        await db
          .select()
          .from(categories)
          .where(
            and(eq(categories.sectionId, sectionId), eq(categories.slug, slug)),
          )
      )[0] ?? null,
  ),
);

const articleCard = {
  id: articles.id,
  slug: articles.slug,
  title: articles.title,
  excerpt: articles.excerpt,
  coverKey: articles.coverKey,
  readingMinutes: articles.readingMinutes,
  publishedAt: articles.publishedAt,
  sectionSlug: sections.slug,
  categorySlug: categories.slug,
  locale: articles.locale,
};
export type ArticleCard = {
  /** The article's own language; cards in the other language carry a badge. */
  locale: string;
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverKey: string | null;
  readingMinutes: number;
  publishedAt: Date | null;
  sectionSlug: string;
  categorySlug: string | null;
};

/**
 * Every published article is listed in both languages. Where a pair exists (Bangla + English
 * translation), only the version in the reader's language is shown, so nothing appears twice.
 */
export function shownIn(locale: Locale) {
  return sql`(${articles.locale} = ${locale} or not exists (
    select 1 from articles t where t.locale = ${locale} and t.status = 'published' and t.id <> ${articles.id}
      and ((${articles.postId} is not null and t.post_id = ${articles.postId})
        or t.translation_of = ${articles.id} or t.id = ${articles.translationOf})))`;
}
const ownFirst = (locale: Locale) => desc(sql`${articles.locale} = ${locale}`);

export function listArticles(opts: {
  locale: Locale;
  sectionId?: string;
  categoryId?: string;
  limit?: number;
}) {
  return safe(
    [] as ArticleCard[],
    async () =>
      (await db
        .select(articleCard)
        .from(articles)
        .innerJoin(sections, eq(sections.id, articles.sectionId))
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .where(
          and(
            shownIn(opts.locale),
            eq(articles.status, "published"),
            opts.sectionId ? eq(articles.sectionId, opts.sectionId) : undefined,
            opts.categoryId ? inCategoryTree(opts.categoryId) : undefined,
          ),
        )
        .orderBy(ownFirst(opts.locale), desc(articles.publishedAt))
        .limit(opts.limit ?? 24)) as ArticleCard[],
  );
}

/** Published articles by one author, co-written ones included (their public profile), newest first. */
export function authorArticles(userId: string, locale: Locale, limit = 12) {
  return safe(
    [] as ArticleCard[],
    async () =>
      (await db
        .select(articleCard)
        .from(articles)
        .innerJoin(sections, eq(sections.id, articles.sectionId))
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .where(
          and(
            shownIn(locale),
            eq(articles.status, "published"),
            writtenBy(userId),
          ),
        )
        .orderBy(desc(articles.publishedAt))
        .limit(limit)) as ArticleCard[],
  );
}

/** Every published article's URL parts, for prerendering at build time (so no reader gets a cold render). */
export async function publishedArticlePaths(limit = 500) {
  const rows = await db
    .select({
      lang: articles.locale,
      section: sections.slug,
      category: categories.slug,
      slug: articles.slug,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(eq(articles.status, "published"))
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
  return rows.map((r) => ({
    lang: r.lang,
    section: r.section,
    category: r.category ?? "general",
    slug: r.slug,
  }));
}

export type VersionLink = {
  id: string;
  locale: string;
  slug: string;
  sectionSlug: string;
  categorySlug: string | null;
  original: boolean;
};

/**
 * Published language versions of the post an article belongs to (itself included). Uses the post
 * link, and `translation_of` for rows the backfill hasn't reached yet.
 */
async function publishedVersions(a: {
  id: string;
  postId: string | null;
  translationOf: string | null;
}): Promise<VersionLink[]> {
  const root = a.translationOf ?? a.id;
  const rows = await db
    .select({
      id: articles.id,
      locale: articles.locale,
      slug: articles.slug,
      sectionSlug: sections.slug,
      categorySlug: categories.slug,
      status: articles.translationStatus,
      translationOf: articles.translationOf,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(
      and(
        eq(articles.status, "published"),
        or(
          a.postId ? eq(articles.postId, a.postId) : undefined,
          eq(articles.id, root),
          eq(articles.translationOf, root),
        ),
      ),
    );
  // One per language (the unique index guarantees it for linked rows; legacy rows: first wins).
  const seen = new Set<string>();
  return rows
    .sort((x, y) => Number(y.id === a.id) - Number(x.id === a.id))
    .filter((r) => !seen.has(r.locale) && seen.add(r.locale))
    .map((r) => ({
      id: r.id,
      locale: r.locale,
      slug: r.slug,
      sectionSlug: r.sectionSlug,
      categorySlug: r.categorySlug,
      original: r.status === "original" && !r.translationOf,
    }));
}

/**
 * An article for a reader on /<locale>. If the slug belongs to the other language: when the post
 * has a version in this language, `translated` is set so the page redirects there; otherwise the
 * original is shown under this language's pages with a notice (content keeps its own language).
 * `versions` lists the post's published versions, for hreflang and the language switch.
 */
export const getArticle = cache((locale: Locale, slug: string) =>
  safe(null, async () => {
    const rows = await db
      .select({
        article: articles,
        authorName: users.name,
        authorImage: users.image,
        authorUsername: users.username,
        authorBio: profiles.bio,
        sectionSlug: sections.slug,
        categorySlug: categories.slug,
      })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .leftJoin(users, eq(users.id, articles.authorId))
      .leftJoin(profiles, eq(profiles.userId, articles.authorId))
      .where(and(eq(articles.slug, slug), eq(articles.status, "published")))
      .orderBy(desc(sql`${articles.locale} = ${locale}`));
    const row = rows[0];
    if (!row) return null;
    const versions = await publishedVersions(row.article);
    const originalLocale = versions.find((v) => v.original)?.locale ?? null;
    const translated =
      row.article.locale === locale
        ? null
        : (versions.find((v) => v.locale === locale) ?? null);
    return { ...row, translated, versions, originalLocale };
  }),
);

export function listDocuments(categoryId?: string) {
  return safe([] as (typeof documents.$inferSelect)[], () =>
    db
      .select()
      .from(documents)
      .where(
        and(
          eq(documents.status, "published"),
          categoryId ? eq(documents.categoryId, categoryId) : undefined,
        ),
      )
      .orderBy(asc(documents.titleBn))
      .limit(200),
  );
}

export function listQuotes(locale: Locale, categoryId?: string) {
  return safe([] as (typeof quotes.$inferSelect)[], () =>
    db
      .select()
      .from(quotes)
      .where(
        and(
          eq(quotes.status, "published"),
          eq(quotes.locale, locale),
          categoryId ? eq(quotes.categoryId, categoryId) : undefined,
        ),
      )
      .orderBy(desc(quotes.createdAt))
      .limit(100),
  );
}

/* ---------------------------------------------------------------- exams */

/** `newest` with `limit`: the latest few exams (the /exams start state), not the browsing order. */
export type ExamFilter = {
  levelId?: string;
  levelIds?: string[];
  subjectId?: string;
  mode?: "live" | "practice";
  q?: string;
  newest?: boolean;
  limit?: number;
  /** Only these (the next cards of a list the reader scrolls). */
  ids?: string[];
};

export function listOpenExams(locale: Locale, f: ExamFilter = {}) {
  return safe([] as Awaited<ReturnType<typeof examListQuery>>, () =>
    examListQuery(locale, f),
  );
}

function examListQuery(locale: Locale, f: ExamFilter = {}) {
  return (
    db
      .select({
        exam: exams,
        levelBn: levels.nameBn,
        levelEn: levels.nameEn,
        subjectBn: subjects.nameBn,
        subjectEn: subjects.nameEn,
        subjectSlug: subjects.slug,
        questionCount: sql<number>`(select count(*)::int from ${examQuestions} where ${examQuestions.examId} = ${exams.id})`,
        attempts: sql<number>`(select count(*)::int from exam_attempts a where a.exam_id = ${exams.id} and a.status = 'graded')`,
        negative: sql<boolean>`exists (select 1 from ${examQuestions} eq join questions q on q.id = eq.question_id where eq.exam_id = ${exams.id} and q.negative_marks > 0)`,
      })
      .from(exams)
      .leftJoin(levels, eq(levels.id, exams.levelId))
      .leftJoin(subjects, eq(subjects.id, exams.subjectId))
      .where(
        and(
          inArray(exams.status, ["open", "scheduled"]),
          eq(exams.custom, false),
          isNull(exams.joinCode), // institution quizzes are unlisted
          f.ids ? inArray(exams.id, f.ids) : undefined,
          f.levelId ? eq(exams.levelId, f.levelId) : undefined,
          f.levelIds?.length ? inArray(exams.levelId, f.levelIds) : undefined,
          f.subjectId ? eq(exams.subjectId, f.subjectId) : undefined,
          f.mode ? eq(exams.mode, f.mode) : undefined,
          f.q
            ? sql`(${exams.title} ilike ${"%" + f.q.replace(/[%_\\]/g, "") + "%"} or ${exams.description} ilike ${"%" + f.q.replace(/[%_\\]/g, "") + "%"})`
            : undefined,
        ),
      )
      // Every public exam in both languages; the reader's own language first.
      .orderBy(
        ...(f.newest
          ? [desc(sql`${exams.locale} = ${locale}`), desc(exams.createdAt)]
          : [
              desc(sql`${exams.locale} = ${locale}`),
              desc(exams.mode),
              asc(exams.startsAt),
              desc(exams.createdAt),
            ]),
      )
      .limit(Math.min(f.limit ?? 120, 400))
  );
}

/** The question types of these exams (top-level ones), for the sorts of paper on /exams (lib/exam/kinds.ts). */
export async function examTypes(ids: string[]): Promise<Map<string, string[]>> {
  if (!ids.length) return new Map();
  const rows = await safe([] as { id: string; types: string[] }[], () =>
    db
      .select({ id: examQuestions.examId, types: sql<string[]>`array_agg(distinct ${questions.type}::text)` })
      .from(examQuestions)
      .innerJoin(questions, eq(questions.id, examQuestions.questionId))
      .where(inArray(examQuestions.examId, ids))
      .groupBy(examQuestions.examId),
  );
  return new Map(rows.map((r) => [r.id, r.types]));
}

/** Every visible level with its parent (family → exam), for the class and sub-class menus on /exams. */
export const levelTree = cache(() =>
  safe(
    [] as {
      id: string;
      parentId: string | null;
      slug: string;
      nameBn: string;
      nameEn: string;
    }[],
    () =>
      db
        .select({
          id: levels.id,
          parentId: levels.parentId,
          slug: levels.slug,
          nameBn: levels.nameBn,
          nameEn: levels.nameEn,
        })
        .from(levels)
        .where(eq(levels.hidden, false))
        .orderBy(asc(levels.sort), asc(levels.nameBn)),
  ),
);

/** Levels and subjects that have open public exams (for the filter chips). */
export function examFacets() {
  return safe(
    [] as {
      levelId: string;
      levelSlug: string;
      levelBn: string;
      levelEn: string;
      subjectId: string;
      subjectSlug: string;
      subjectBn: string;
      subjectEn: string;
      n: number;
      live: number;
    }[],
    () =>
      db
        .select({
          levelId: levels.id,
          levelSlug: levels.slug,
          levelBn: levels.nameBn,
          levelEn: levels.nameEn,
          subjectId: subjects.id,
          subjectSlug: subjects.slug,
          subjectBn: subjects.nameBn,
          subjectEn: subjects.nameEn,
          n: sql<number>`count(*)::int`,
          live: sql<number>`(count(*) filter (where ${exams.mode} = 'live'))::int`,
        })
        .from(exams)
        .innerJoin(levels, eq(levels.id, exams.levelId))
        .innerJoin(subjects, eq(subjects.id, exams.subjectId))
        .where(
          and(
            inArray(exams.status, ["open", "scheduled"]),
            eq(exams.custom, false),
            isNull(exams.joinCode),
          ),
        )
        .groupBy(
          levels.id,
          levels.slug,
          levels.nameBn,
          levels.nameEn,
          levels.sort,
          subjects.id,
          subjects.slug,
          subjects.nameBn,
          subjects.nameEn,
        )
        .orderBy(asc(levels.sort)),
  );
}

export const getExamBySlug = cache((slug: string) =>
  safe(
    null as typeof exams.$inferSelect | null,
    async () =>
      (await db.select().from(exams).where(eq(exams.slug, slug)))[0] ?? null,
  ),
);

/* ---------------------------------------------------------------- navigation & home */

export type NavSection = {
  slug: string;
  nameBn: string;
  nameEn: string;
  taglineBn: string | null;
  taglineEn: string | null;
  icon: string | null;
  categories: {
    slug: string;
    nameBn: string;
    nameEn: string;
    children: { slug: string; nameBn: string; nameEn: string }[];
  }[];
};

/** Sections with their top-level categories, for the mega menu, drawer and footer. */
async function navTreeNow(): Promise<NavSection[]> {
  {
    const [secs, cats] = await Promise.all([
      db
        .select()
        .from(sections)
        .where(eq(sections.isActive, true))
        .orderBy(asc(sections.sort)),
      db
        .select({
          id: categories.id,
          parentId: categories.parentId,
          sectionId: categories.sectionId,
          slug: categories.slug,
          nameBn: categories.nameBn,
          nameEn: categories.nameEn,
        })
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(asc(categories.sort), asc(categories.nameBn)),
    ]);
    const kids = (id: string) =>
      cats
        .filter((c) => c.parentId === id)
        .map(({ slug, nameBn, nameEn }) => ({ slug, nameBn, nameEn }));
    return secs.map((s) => ({
      slug: s.slug,
      nameBn: s.nameBn,
      nameEn: s.nameEn,
      taglineBn: s.taglineBn,
      taglineEn: s.taglineEn,
      icon: s.icon,
      categories: cats
        .filter((c) => c.sectionId === s.id && !c.parentId)
        .map(({ id, slug, nameBn, nameEn }) => ({
          slug,
          nameBn,
          nameEn,
          children: kids(id),
        })),
    }));
  }
}
// In every page's header: built once for all Workers, rebuilt when sections or categories change.
const sharedNavTree = shared("nav:tree", [SHARED.content], DAY, navTreeNow);
export const getNavTree = cache(() =>
  safe([] as NavSection[], () => sharedNavTree()),
);

/** Exam levels (SSC, HSC, admission, job…) for the "Learn" menu's shortcuts to /exams?level=. */
const sharedNavLevels = shared("nav:levels", [SHARED.syllabus], DAY, () =>
  db
    .select({
      id: levels.id,
      slug: levels.slug,
      nameBn: levels.nameBn,
      nameEn: levels.nameEn,
    })
    .from(levels)
    .where(and(isNull(levels.parentId), eq(levels.hidden, false)))
    .orderBy(asc(levels.sort)),
);
export const getNavLevels = cache(() =>
  safe(
    [] as { id: string; slug: string; nameBn: string; nameEn: string }[],
    () => sharedNavLevels(),
  ),
);

/** Counts for the home page stats strip. */
export const getSiteStats = cache((locale: Locale) =>
  safe({ articles: 0, exams: 0, documents: 0, questions: 0 }, async () => {
    const [row] = await db.execute<{
      articles: number;
      exams: number;
      documents: number;
      questions: number;
    }>(sql`
      select
        (select count(*)::int from ${articles} where ${articles.status} = 'published' and ${shownIn(locale)}) as articles,
        (select count(*)::int from ${exams} where ${exams.status} in ('open', 'scheduled', 'closed') and not ${exams.custom}) as exams,
        (select count(*)::int from ${documents} where ${documents.status} = 'published') as documents,
        (select count(*)::int from questions where status = 'active') as questions
    `);
    return row ?? { articles: 0, exams: 0, documents: 0, questions: 0 };
  }),
);

/** Same-category (then same-section) articles for "read next". */
export function relatedArticles(
  locale: Locale,
  article: {
    id: string;
    sectionId: string;
    categoryId: string | null;
    translationOf: string | null;
    postId: string | null;
  },
  limit = 3,
) {
  return safe([] as ArticleCard[], async () => {
    const rows = (await db
      .select(articleCard)
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(
        and(
          shownIn(locale),
          eq(articles.status, "published"),
          eq(articles.sectionId, article.sectionId),
          sql`${articles.id} <> ${article.id}`,
          // never the other-language version of this same article
          sql`${articles.id} is distinct from ${article.translationOf}`,
          sql`${articles.translationOf} is distinct from ${article.id}`,
          article.postId
            ? sql`${articles.postId} is distinct from ${article.postId}`
            : undefined,
        ),
      )
      .orderBy(
        ownFirst(locale),
        article.categoryId
          ? sql`(${articles.categoryId} = ${article.categoryId}) desc nulls last`
          : desc(articles.publishedAt),
        desc(articles.publishedAt),
      )
      .limit(limit)) as ArticleCard[];
    return rows;
  });
}

/** A quote that changes once a day (deterministic, no extra state). */
export const quoteOfTheDay = cache((locale: Locale) =>
  safe(
    null as { text: string; author: string; source: string | null } | null,
    async () => {
      const day = Math.floor(Date.now() / 86_400_000);
      const [{ n }] = await db.execute<{ n: number }>(
        sql`select count(*)::int as n from ${quotes} where ${quotes.status} = 'published' and ${quotes.locale} = ${locale}`,
      );
      if (!n) return null;
      const [q] = await db
        .select({
          text: quotes.text,
          author: quotes.author,
          source: quotes.source,
        })
        .from(quotes)
        .where(and(eq(quotes.status, "published"), eq(quotes.locale, locale)))
        .orderBy(asc(quotes.createdAt))
        .offset(day % n)
        .limit(1);
      return q ?? null;
    },
  ),
);

/** The reader's saved articles, newest save first. */
export function savedArticles(userId: string, limit = 12) {
  return safe([] as ArticleCard[], async () => {
    return (await db
      .select(articleCard)
      .from(bookmarks)
      .innerJoin(articles, eq(articles.id, bookmarks.articleId))
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(
        and(eq(bookmarks.userId, userId), eq(articles.status, "published")),
      )
      .orderBy(desc(bookmarks.createdAt))
      .limit(limit)) as ArticleCard[];
  });
}

/** Items per category in a section (articles, documents or quotes, by section kind). */
export async function categoryCounts(
  sectionId: string,
  kind: "knowledge" | "resource" | "quotes",
  locale: Locale,
) {
  // Shared by everyone; a Map can't be stored as JSON, so its entries are.
  return new Map(await sharedCounts(sectionId, kind, locale));
}

// An hour at most; publishing, unpublishing or moving a post clears it at once (SHARED.content).
const sharedCounts = shared(
  "categories:counts",
  [SHARED.content],
  3600,
  async (
    sectionId: string,
    kind: "knowledge" | "resource" | "quotes",
    locale: Locale,
  ) => [...(await categoryCountsNow(sectionId, kind, locale))],
);

function categoryCountsNow(
  sectionId: string,
  kind: "knowledge" | "resource" | "quotes",
  locale: Locale,
) {
  return safe(new Map<string, number>(), async () => {
    const rows =
      kind === "resource"
        ? await db
            .select({ id: documents.categoryId, n: sql<number>`count(*)::int` })
            .from(documents)
            .innerJoin(categories, eq(categories.id, documents.categoryId))
            .where(
              and(
                eq(categories.sectionId, sectionId),
                eq(documents.status, "published"),
              ),
            )
            .groupBy(documents.categoryId)
        : kind === "quotes"
          ? await db
              .select({ id: quotes.categoryId, n: sql<number>`count(*)::int` })
              .from(quotes)
              .innerJoin(categories, eq(categories.id, quotes.categoryId))
              .where(
                and(
                  eq(categories.sectionId, sectionId),
                  eq(quotes.status, "published"),
                  eq(quotes.locale, locale),
                ),
              )
              .groupBy(quotes.categoryId)
          : await db
              .select({
                id: articles.categoryId,
                n: sql<number>`count(*)::int`,
              })
              .from(articles)
              .where(
                and(
                  eq(articles.sectionId, sectionId),
                  eq(articles.status, "published"),
                  shownIn(locale),
                ),
              )
              .groupBy(articles.categoryId);
    // A parent category counts its sub-categories' posts too.
    const parents = new Map(
      (
        await db
          .select({ id: categories.id, parent: categories.parentId })
          .from(categories)
          .where(eq(categories.sectionId, sectionId))
      ).map((c) => [c.id, c.parent]),
    );
    const out = new Map<string, number>();
    for (const r of rows) {
      if (!r.id) continue;
      out.set(r.id, (out.get(r.id) ?? 0) + r.n);
      const up = parents.get(r.id);
      if (up) out.set(up, (out.get(up) ?? 0) + r.n);
    }
    return out;
  });
}

export const getExamById = cache((id: string) =>
  safe(
    null as typeof exams.$inferSelect | null,
    async () =>
      (await db.select().from(exams).where(eq(exams.id, id)))[0] ?? null,
  ),
);

/** Articles waiting for (expert) review in a section — shown when the section is still empty. */
export const inReviewCount = cache((sectionId: string) =>
  safe(0, async () => {
    const [r] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(articles)
      .where(
        and(eq(articles.sectionId, sectionId), eq(articles.status, "review")),
      );
    return r?.n ?? 0;
  }),
);
