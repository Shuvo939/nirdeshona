import "server-only";

import { and, asc, desc, eq, gt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { helpArticles, helpArticleVersions, helpFeedback, helpSearches, docFeedback } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { normalize, search } from "./search";

/** Help topics, in the order the help centre shows them. */
export const HELP_TOPICS = ["start", "account", "exams", "courses", "community", "plans", "tools"] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

export type HelpArticle = typeof helpArticles.$inferSelect;
export type HelpCard = Pick<HelpArticle, "id" | "slug" | "topic" | "title" | "summary" | "body" | "keywords" | "views" | "sort">;

const cardCols = {
  id: helpArticles.id,
  slug: helpArticles.slug,
  topic: helpArticles.topic,
  title: helpArticles.title,
  summary: helpArticles.summary,
  body: helpArticles.body,
  keywords: helpArticles.keywords,
  views: helpArticles.views,
  sort: helpArticles.sort,
};

/** Every published article in a language (a few dozen at most), kept briefly per isolate. */
const memo = new Map<string, { at: number; rows: HelpCard[] }>();
export async function publishedHelp(locale: Locale): Promise<HelpCard[]> {
  const hit = memo.get(locale);
  if (hit && Date.now() - hit.at < 60_000) return hit.rows;
  const rows = await db
    .select(cardCols)
    .from(helpArticles)
    .where(and(eq(helpArticles.locale, locale), eq(helpArticles.status, "published")))
    .orderBy(asc(helpArticles.sort), asc(helpArticles.title));
  memo.set(locale, { at: Date.now(), rows });
  return rows;
}

export async function getHelpArticle(locale: Locale, slug: string): Promise<HelpArticle | null> {
  const [row] = await db
    .select()
    .from(helpArticles)
    .where(and(eq(helpArticles.locale, locale), eq(helpArticles.slug, slug), eq(helpArticles.status, "published")));
  return row ?? null;
}

/** Search the help centre and log what was asked (without who asked). */
export async function searchHelp(locale: Locale, q: string, source: "search" | "assistant", limit = 8) {
  const docs = await publishedHelp(locale);
  const hits = search(q, docs, limit).map((h) => h.doc);
  const query = normalize(q).slice(0, 200);
  if (query) await db.insert(helpSearches).values({ locale, query, results: hits.length, source }).catch(() => {});
  return hits;
}

export async function addHelpView(id: string) {
  await db
    .update(helpArticles)
    .set({ views: sql`${helpArticles.views} + 1` })
    .where(eq(helpArticles.id, id));
}

export async function recordHelpFeedback(id: string, helpful: boolean, note: string | null) {
  const [row] = await db
    .update(helpArticles)
    .set(helpful ? { helpfulYes: sql`${helpArticles.helpfulYes} + 1` } : { helpfulNo: sql`${helpArticles.helpfulNo} + 1` })
    .where(eq(helpArticles.id, id))
    .returning({ id: helpArticles.id });
  if (!row) return false;
  await db.insert(helpFeedback).values({ articleId: id, helpful, note: note?.trim().slice(0, 500) || null });
  return true;
}

/** Documentation pages: "was this helpful?" and an optional note on a "no". */
export async function recordDocFeedback(locale: string, path: string, helpful: boolean, note: string | null) {
  await db.insert(docFeedback).values({ locale, path: path.slice(0, 200), helpful, note: note?.trim().slice(0, 500) || null });
}

/** For the admin Help page: each documentation page's yes / no and its latest notes. */
export async function docFeedbackSummary() {
  const [pages, notes] = await Promise.all([
    db
      .select({ path: docFeedback.path, locale: docFeedback.locale, yes: sql<number>`count(*) filter (where ${docFeedback.helpful})::int`, no: sql<number>`count(*) filter (where not ${docFeedback.helpful})::int` })
      .from(docFeedback)
      .groupBy(docFeedback.path, docFeedback.locale)
      .orderBy(desc(sql`count(*) filter (where not ${docFeedback.helpful})`))
      .limit(50),
    db
      .select({ path: docFeedback.path, locale: docFeedback.locale, note: docFeedback.note, createdAt: docFeedback.createdAt })
      .from(docFeedback)
      .where(sql`${docFeedback.note} is not null`)
      .orderBy(desc(docFeedback.createdAt))
      .limit(30),
  ]);
  return { pages, notes };
}

// ── Admin

export function listHelpAdmin() {
  return db
    .select({
      id: helpArticles.id,
      locale: helpArticles.locale,
      slug: helpArticles.slug,
      topic: helpArticles.topic,
      title: helpArticles.title,
      status: helpArticles.status,
      version: helpArticles.version,
      views: helpArticles.views,
      helpfulYes: helpArticles.helpfulYes,
      helpfulNo: helpArticles.helpfulNo,
      updatedAt: helpArticles.updatedAt,
    })
    .from(helpArticles)
    .orderBy(asc(helpArticles.locale), asc(helpArticles.topic), asc(helpArticles.sort));
}

export async function getHelpById(id: string) {
  const [row] = await db.select().from(helpArticles).where(eq(helpArticles.id, id));
  if (!row) return null;
  const [versions, notes] = await Promise.all([
    db
      .select({ version: helpArticleVersions.version, title: helpArticleVersions.title, createdAt: helpArticleVersions.createdAt })
      .from(helpArticleVersions)
      .where(eq(helpArticleVersions.articleId, id))
      .orderBy(desc(helpArticleVersions.version))
      .limit(20),
    db
      .select({ helpful: helpFeedback.helpful, note: helpFeedback.note, createdAt: helpFeedback.createdAt })
      .from(helpFeedback)
      .where(and(eq(helpFeedback.articleId, id), sql`${helpFeedback.note} is not null`))
      .orderBy(desc(helpFeedback.createdAt))
      .limit(20),
  ]);
  return { row, versions, notes };
}

export type HelpInput = { locale: Locale; slug: string; topic: string; title: string; summary: string | null; body: string; keywords: string[]; status: "draft" | "published"; sort: number };

/** Create, or save a new version (the old text goes to help_article_versions). */
export async function saveHelp(id: string | null, input: HelpInput, editor: string): Promise<string> {
  memo.clear();
  if (!id) {
    const [row] = await db
      .insert(helpArticles)
      .values({ ...input, updatedBy: editor })
      .returning({ id: helpArticles.id });
    return row.id;
  }
  return db.transaction(async (tx) => {
    const [old] = await tx.select().from(helpArticles).where(eq(helpArticles.id, id)).for("update");
    if (!old) throw new Error("not found");
    const changed = old.title !== input.title || old.body !== input.body || (old.summary ?? null) !== input.summary || old.keywords.join("|") !== input.keywords.join("|");
    if (changed) {
      await tx.insert(helpArticleVersions).values({ articleId: id, version: old.version, title: old.title, summary: old.summary, body: old.body, keywords: old.keywords, editedBy: old.updatedBy });
    }
    await tx
      .update(helpArticles)
      .set({ ...input, version: changed ? old.version + 1 : old.version, updatedBy: editor, updatedAt: new Date() })
      .where(eq(helpArticles.id, id));
    return id;
  });
}

export async function deleteHelp(id: string) {
  memo.clear();
  await db.delete(helpArticles).where(eq(helpArticles.id, id));
}

/** What people searched for in the last 30 days: most asked, and asked but not found. */
export async function helpSearchStats(days = 30) {
  const since = new Date(Date.now() - days * 86_400_000);
  const base = (zero: boolean) =>
    db
      .select({ query: helpSearches.query, locale: helpSearches.locale, n: sql<number>`count(*)::int` })
      .from(helpSearches)
      .where(and(gt(helpSearches.createdAt, since), zero ? eq(helpSearches.results, 0) : undefined))
      .groupBy(helpSearches.query, helpSearches.locale)
      .orderBy(desc(sql`count(*)`))
      .limit(15);
  const [top, missing] = await Promise.all([base(false), base(true)]);
  return { top, missing };
}
