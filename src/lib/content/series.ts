import "server-only";

import { and, asc, eq, inArray, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { articleAuthors, articles, categories, sections, series, users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { slugify } from "@/lib/slug";

import { shownIn } from "./queries";

/* Series (posts read in order) and co-authors: what the admin editor sets and the post page shows. */

/** Put a post in a series (created on first use, matched by its slug) at a position; null takes it out. */
export async function setSeries(articleId: string, title: string | null, order: number | null) {
  if (!title) {
    await db.update(articles).set({ seriesId: null, seriesOrder: null }).where(eq(articles.id, articleId));
    return null;
  }
  const slug = slugify(title);
  let [row] = await db.select({ id: series.id }).from(series).where(eq(series.slug, slug));
  if (!row) [row] = await db.insert(series).values({ slug, titleBn: title }).onConflictDoNothing().returning({ id: series.id });
  if (!row) [row] = await db.select({ id: series.id }).from(series).where(eq(series.slug, slug));
  await db.update(articles).set({ seriesId: row.id, seriesOrder: order }).where(eq(articles.id, articleId));
  return row.id;
}

/** Existing series names, for the editor's suggestions. */
export async function allSeries() {
  return db.select({ id: series.id, title: series.titleBn }).from(series).orderBy(asc(series.titleBn));
}

/** The published parts of a series in the reader's language (the other language fills gaps). */
export async function seriesParts(seriesId: string, locale: Locale) {
  const [s] = await db.select().from(series).where(eq(series.id, seriesId));
  if (!s) return null;
  const parts = await db
    .select({ id: articles.id, title: articles.title, slug: articles.slug, order: articles.seriesOrder, sectionSlug: sections.slug, categorySlug: categories.slug })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.seriesId, seriesId), eq(articles.status, "published"), shownIn(locale)))
    .orderBy(asc(articles.seriesOrder), asc(articles.publishedAt))
    .limit(60);
  return { title: (locale === "en" && s.titleEn) || s.titleBn, parts };
}

/**
 * Co-authors from a comma/line separated list of usernames, emails or user ids. The lead author is
 * never added twice. `missing` lists entries that matched nobody (the editor fixes them first).
 */
export async function resolveCoAuthors(raw: string, leadId: string | null): Promise<{ ids: string[]; missing: string[] }> {
  const wanted = [...new Set(raw.split(/[,\n]/).map((v) => v.trim().replace(/^@/, "")).filter(Boolean))].slice(0, 10);
  if (!wanted.length) return { ids: [], missing: [] };
  const found = await db
    .select({ id: users.id, email: users.email, username: users.username })
    .from(users)
    .where(or(inArray(users.id, wanted), inArray(users.username, wanted), inArray(sql`lower(${users.email})`, wanted.map((w) => w.toLowerCase()))));
  const match = (w: string) => found.find((u) => u.id === w || u.username === w || u.email.toLowerCase() === w.toLowerCase());
  return {
    ids: [...new Set(wanted.map((w) => match(w)?.id).filter((v): v is string => !!v && v !== leadId))],
    missing: wanted.filter((w) => !match(w)),
  };
}

/** Replace a post's co-authors (in this order). */
export async function writeCoAuthors(articleId: string, ids: string[]) {
  await db.delete(articleAuthors).where(eq(articleAuthors.articleId, articleId));
  if (ids.length) await db.insert(articleAuthors).values(ids.map((userId, sort) => ({ articleId, userId, sort })));
}

/** Co-authors as the editor shows them (usernames where set, else emails). */
export async function coAuthorList(articleId: string): Promise<string> {
  const rows = await db
    .select({ username: users.username, email: users.email })
    .from(articleAuthors)
    .innerJoin(users, eq(users.id, articleAuthors.userId))
    .where(eq(articleAuthors.articleId, articleId))
    .orderBy(asc(articleAuthors.sort));
  return rows.map((r) => r.username ?? r.email).join(", ");
}
