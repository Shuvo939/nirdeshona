import "server-only";

import { and, eq, inArray, ne, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { articles, posts } from "@/lib/db/schema";

import { contentHash } from "./versions";

/*
 * Writes for language versions (see lib/content/versions.ts). Used by every action that creates or
 * edits an article, so the post link, translation status and "needs review" flag stay right.
 * Rows from before the backfill (post_id null) still work through `translation_of`.
 */

type Existing = { id: string; locale: string; postId: string | null; translationOf: string | null; translationStatus: string; basedOnHash: string | null; title: string; body: string };

export type VersionFields = { postId: string; translationStatus: "original" | "human" | "ai_draft" | "needs_review"; basedOnHash: string | null };

/** Error codes (admin shows them as messages). */
export type VersionError = "original_missing" | "self_link" | "link_to_translation" | "same_language" | "language_taken" | "has_translations";

async function otherVersions(postId: string, selfId: string) {
  return db.select({ id: articles.id, locale: articles.locale }).from(articles).where(and(eq(articles.postId, postId), ne(articles.id, selfId)));
}

/**
 * Post link for an article about to be saved. `id` is the article's id (for a new article, the
 * id it will be inserted with). `translationOf` is the editor's explicit choice; nothing is guessed.
 * `reviewed`: the editor confirmed the translation matches the current original.
 */
export async function resolveVersion(opts: { id: string; locale: string; translationOf: string | null; existing: Existing | null; reviewed?: boolean }): Promise<VersionFields | { error: VersionError }> {
  const { id, locale, translationOf, existing } = opts;

  if (!translationOf) {
    // An original. It was one before: keep its post (and its translations). It was a translation:
    // it becomes its own post.
    const wasOriginal = existing && !existing.translationOf;
    const postId = wasOriginal && existing.postId ? existing.postId : id;
    if (postId === id) await db.insert(posts).values({ id, originalLocale: locale }).onConflictDoNothing();
    if ((await otherVersions(postId, id)).some((v) => v.locale === locale)) return { error: "language_taken" };
    if (wasOriginal && existing.postId && existing.locale !== locale) await db.update(posts).set({ originalLocale: locale }).where(eq(posts.id, existing.postId));
    return { postId, translationStatus: "original", basedOnHash: null };
  }

  if (translationOf === id) return { error: "self_link" };
  const [parent] = await db
    .select({ id: articles.id, locale: articles.locale, postId: articles.postId, translationOf: articles.translationOf, title: articles.title, body: articles.body })
    .from(articles)
    .where(eq(articles.id, translationOf));
  if (!parent) return { error: "original_missing" };
  if (parent.translationOf) return { error: "link_to_translation" };
  if (parent.locale === locale) return { error: "same_language" };

  // An original that other versions point to can't itself become a translation.
  if (existing && !existing.translationOf && existing.postId && (await otherVersions(existing.postId, id)).length) return { error: "has_translations" };

  const postId = parent.postId ?? parent.id;
  if (!parent.postId) {
    await db.insert(posts).values({ id: postId, originalLocale: parent.locale }).onConflictDoNothing();
    await db.update(articles).set({ postId }).where(and(eq(articles.id, parent.id), sql`${articles.postId} is null`));
  }
  if ((await otherVersions(postId, id)).some((v) => v.locale === locale)) return { error: "language_taken" };

  const originalHash = await contentHash(parent.title, parent.body);
  const sameLink = existing && existing.postId === postId && existing.translationStatus !== "original";
  if (sameLink && !opts.reviewed) {
    return { postId, translationStatus: existing.translationStatus as VersionFields["translationStatus"], basedOnHash: existing.basedOnHash };
  }
  // Newly linked, or the editor confirmed it's up to date.
  return { postId, translationStatus: "human", basedOnHash: originalHash };
}

/**
 * After an original's title or body changed: every translation made from an older text is marked
 * "needs review" (AI drafts too). Translations already matching the new text are left alone.
 */
export async function markTranslationsStale(original: { id: string; postId: string | null; translationStatus: string; title: string; body: string }): Promise<number> {
  if (!original.postId || original.translationStatus !== "original") return 0;
  const hash = await contentHash(original.title, original.body);
  const rows = await db
    .update(articles)
    .set({ translationStatus: "needs_review" })
    .where(
      and(
        eq(articles.postId, original.postId),
        ne(articles.id, original.id),
        inArray(articles.translationStatus, ["human", "ai_draft"]),
        sql`${articles.basedOnHash} is distinct from ${hash}`,
      ),
    )
    .returning({ id: articles.id });
  return rows.length;
}

/** A new original (blog writer, seed): its own post. Returns the fields to insert with. */
export async function newOriginal(id: string, locale: string): Promise<VersionFields> {
  await db.insert(posts).values({ id, originalLocale: locale }).onConflictDoNothing();
  return { postId: id, translationStatus: "original", basedOnHash: null };
}

/** True when another version of the post already uses `locale` (changing a version's language). */
export async function localeTaken(postId: string | null, locale: string, selfId: string): Promise<boolean> {
  if (!postId) return false;
  return (await otherVersions(postId, selfId)).some((v) => v.locale === locale);
}

/**
 * After a version was deleted: a post with no versions left goes too; if its original went, the
 * oldest remaining version becomes the original (its text is now the reference).
 */
export async function afterVersionDeleted(postId: string | null): Promise<void> {
  if (!postId) return;
  const left = await db
    .select({ id: articles.id, locale: articles.locale, status: articles.translationStatus })
    .from(articles)
    .where(eq(articles.postId, postId))
    .orderBy(articles.createdAt);
  if (!left.length) {
    await db.delete(posts).where(eq(posts.id, postId));
    return;
  }
  if (left.some((v) => v.status === "original")) return;
  await db.update(articles).set({ translationStatus: "original", basedOnHash: null }).where(eq(articles.id, left[0].id));
  await db.update(posts).set({ originalLocale: left[0].locale }).where(eq(posts.id, postId));
}
