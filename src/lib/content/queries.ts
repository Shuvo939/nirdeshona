import "server-only";

import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/lib/db";
import { articles, categories, documents, examQuestions, exams, levels, quotes, sections, subjects, users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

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
    return fallback;
  }
}

export const getSections = cache(() =>
  safe([] as (typeof sections.$inferSelect)[], () => db.select().from(sections).where(eq(sections.isActive, true)).orderBy(asc(sections.sort))),
);

export const getSection = cache((slug: string) =>
  safe(null as typeof sections.$inferSelect | null, async () => (await db.select().from(sections).where(eq(sections.slug, slug)))[0] ?? null),
);

export const getCategories = cache((sectionId: string) =>
  safe([] as (typeof categories.$inferSelect)[], () =>
    db
      .select()
      .from(categories)
      .where(and(eq(categories.sectionId, sectionId), eq(categories.isActive, true), isNull(categories.parentId)))
      .orderBy(asc(categories.sort)),
  ),
);

export const getCategory = cache((sectionId: string, slug: string) =>
  safe(null as typeof categories.$inferSelect | null, async () =>
    (await db.select().from(categories).where(and(eq(categories.sectionId, sectionId), eq(categories.slug, slug))))[0] ?? null,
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
};
export type ArticleCard = {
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

export function listArticles(opts: { locale: Locale; sectionId?: string; categoryId?: string; limit?: number }) {
  return safe([] as ArticleCard[], async () =>
    (await db
      .select(articleCard)
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .where(
        and(
          eq(articles.locale, opts.locale),
          eq(articles.status, "published"),
          opts.sectionId ? eq(articles.sectionId, opts.sectionId) : undefined,
          opts.categoryId ? eq(articles.categoryId, opts.categoryId) : undefined,
        ),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(opts.limit ?? 24)) as ArticleCard[],
  );
}

export const getArticle = cache((locale: Locale, slug: string) =>
  safe(null, async () => {
    const [row] = await db
      .select({ article: articles, authorName: users.name, sectionSlug: sections.slug, categorySlug: categories.slug })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .leftJoin(users, eq(users.id, articles.authorId))
      .where(and(eq(articles.locale, locale), eq(articles.slug, slug), eq(articles.status, "published")));
    return row ?? null;
  }),
);

/** Cookie-free view counter (best effort). */
export async function countView(articleId: string) {
  await db
    .update(articles)
    .set({ views: sql`${articles.views} + 1` })
    .where(eq(articles.id, articleId))
    .catch(() => {});
}

export function listDocuments(categoryId?: string) {
  return safe([] as (typeof documents.$inferSelect)[], () =>
    db
      .select()
      .from(documents)
      .where(and(eq(documents.status, "published"), categoryId ? eq(documents.categoryId, categoryId) : undefined))
      .orderBy(asc(documents.titleBn))
      .limit(200),
  );
}

export function listQuotes(locale: Locale, categoryId?: string) {
  return safe([] as (typeof quotes.$inferSelect)[], () =>
    db
      .select()
      .from(quotes)
      .where(and(eq(quotes.status, "published"), eq(quotes.locale, locale), categoryId ? eq(quotes.categoryId, categoryId) : undefined))
      .orderBy(desc(quotes.createdAt))
      .limit(100),
  );
}

/* ---------------------------------------------------------------- exams */

export function listOpenExams(locale: Locale) {
  return safe([] as Awaited<ReturnType<typeof examListQuery>>, () => examListQuery(locale));
}

function examListQuery(locale: Locale) {
  return db
    .select({
      exam: exams,
      levelBn: levels.nameBn,
      levelEn: levels.nameEn,
      subjectBn: subjects.nameBn,
      subjectEn: subjects.nameEn,
      questionCount: sql<number>`(select count(*)::int from ${examQuestions} where ${examQuestions.examId} = ${exams.id})`,
    })
    .from(exams)
    .leftJoin(levels, eq(levels.id, exams.levelId))
    .leftJoin(subjects, eq(subjects.id, exams.subjectId))
    .where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.locale, locale)))
    .orderBy(desc(exams.mode), asc(exams.startsAt), desc(exams.createdAt))
    .limit(60);
}

export const getExamBySlug = cache((slug: string) =>
  safe(null as typeof exams.$inferSelect | null, async () => (await db.select().from(exams).where(eq(exams.slug, slug)))[0] ?? null),
);
