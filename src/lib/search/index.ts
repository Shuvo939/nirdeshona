import "server-only";

import { and, desc, eq, ilike, inArray, or, sql, type SQL, isNull } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { db } from "@/lib/db";
import { articles, categories, documents, exams, sections } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { likePattern, normalizeQuery, searchVariants } from "./variants";

export type SearchKind = "article" | "exam" | "document" | "category";
/** `lang` is the content's language: an English article can match a Bangla search (shown with a badge). */
export type SearchHit = { kind: SearchKind; id: string; title: string; snippet: string | null; path: string; lang: Locale };

function anyLike(cols: AnyPgColumn[], variants: string[]): SQL {
  const parts = cols.flatMap((c) => variants.map((v) => ilike(c, likePattern(v))));
  return or(...parts)!;
}

/**
 * Site search across published articles, open exams, documents and topics.
 * Plain ILIKE over a few thousand rows is fast enough at this size; when content grows,
 * swap in a pg_trgm index without changing callers.
 */
export async function search(rawQuery: string, locale: Locale, limitPerKind = 6): Promise<SearchHit[]> {
  const q = normalizeQuery(rawQuery);
  if (q.length < 2) return [];
  const v = searchVariants(q);

  try {
    const [arts, exs, docs, cats] = await Promise.all([
      db
        .select({ id: articles.id, title: articles.title, excerpt: articles.excerpt, slug: articles.slug, section: sections.slug, category: categories.slug, lang: articles.locale })
        .from(articles)
        .innerJoin(sections, eq(sections.id, articles.sectionId))
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .where(and(eq(articles.status, "published"), anyLike([articles.title, articles.excerpt, articles.body], v)))
        .orderBy(desc(sql`${articles.locale} = ${locale}`), desc(articles.views))
        .limit(limitPerKind),
      db
        .select({ id: exams.id, title: exams.title, description: exams.description, slug: exams.slug, lang: exams.locale })
        .from(exams)
        .where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode), anyLike([exams.title, exams.description], v)))
        .orderBy(desc(sql`${exams.locale} = ${locale}`))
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
    ]);

    const bn = locale === "bn";
    return [
      ...cats.map((c) => ({ kind: "category" as const, id: c.id, title: bn ? c.nameBn : c.nameEn, snippet: (bn ? c.dBn : c.dEn) ?? null, path: `/${c.section}/${c.slug}`, lang: locale })),
      ...arts.map((a) => ({ kind: "article" as const, id: a.id, title: a.title, snippet: a.excerpt, path: `/${a.section}/${a.category ?? "general"}/${a.slug}`, lang: a.lang as Locale })),
      ...exs.map((e) => ({ kind: "exam" as const, id: e.id, title: e.title, snippet: e.description, path: `/exams/${e.slug}`, lang: e.lang as Locale })),
      ...docs.map((d) => ({ kind: "document" as const, id: d.id, title: bn ? d.titleBn : d.titleEn, snippet: (bn ? d.dBn : d.dEn) ?? null, path: d.category ? `/documents/${d.category}` : "/documents", lang: locale })),
    ];
  } catch (err) {
    console.error("[search]", err instanceof Error ? err.message : err);
    return [];
  }
}
