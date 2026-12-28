import "server-only";

import { and, desc, eq, inArray, ne, or } from "drizzle-orm";
import { after } from "next/server";

import { AiError, completeJson, configuredProviders } from "@/lib/ai";
import { queueWait } from "@/lib/ai/limits";
import { db } from "@/lib/db";
import { articles, posts, translationJobs } from "@/lib/db/schema";
import { bindings } from "@/lib/env";
import { readingMinutes, slugify } from "@/lib/slug";

import { chunk, protect, restore } from "./translate-md";
import { contentHash } from "./versions";

/*
 * AI drafts of an article in the other language. An editor asks; a job row is written and the
 * work runs on the translate queue (in development: after the response). The result is a new
 * language version with translation_status 'ai_draft' and status 'draft': it is never published
 * until a person has read it and ticked "I checked this translation" (see saveArticle).
 *
 * Only the article's own public text is sent — no author or reader data.
 */

export const TRANSLATE_PROMPT_VERSION = "article-translate-v1";
const LANG = { bn: "Bangla (Bengali script; natural, clear Bangladeshi Bangla as used in good educational writing)", en: "English (clear, plain international English)" } as const;
type Lang = keyof typeof LANG;

export const translationConfigured = () => configuredProviders().length > 0;

export type RequestError = "not_found" | "same_language" | "exists" | "busy" | "not_configured";

/** Queue an AI draft of `sourceId`'s post in `target`. Translates from the post's original. */
export async function requestTranslation(sourceId: string, target: Lang, userId: string): Promise<{ jobId: string } | { error: RequestError }> {
  if (!translationConfigured()) return { error: "not_configured" };
  const [src] = await db.select({ id: articles.id, locale: articles.locale, postId: articles.postId, translationOf: articles.translationOf }).from(articles).where(eq(articles.id, sourceId));
  if (!src) return { error: "not_found" };
  const originalId = src.translationOf ?? src.id;
  const [original] = originalId === src.id ? [src] : await db.select({ id: articles.id, locale: articles.locale, postId: articles.postId, translationOf: articles.translationOf }).from(articles).where(eq(articles.id, originalId));
  if (!original) return { error: "not_found" };
  if (original.locale === target) return { error: "same_language" };

  // Make sure the original has a post (rows from before the backfill).
  const postId = original.postId ?? original.id;
  if (!original.postId) {
    await db.insert(posts).values({ id: postId, originalLocale: original.locale }).onConflictDoNothing();
    await db.update(articles).set({ postId }).where(eq(articles.id, original.id));
  }
  const taken = await db
    .select({ id: articles.id })
    .from(articles)
    // Versions linked either way (post_id, or only translation_of on rows the backfill hasn't reached).
    .where(and(eq(articles.locale, target), or(eq(articles.postId, postId), eq(articles.translationOf, original.id))));
  if (taken.length) return { error: "exists" };
  const [running] = await db
    .select({ id: translationJobs.id })
    .from(translationJobs)
    .where(and(eq(translationJobs.postId, postId), eq(translationJobs.targetLocale, target), inArray(translationJobs.status, ["queued", "running"])));
  if (running) return { error: "busy" };

  const [job] = await db
    .insert(translationJobs)
    .values({ postId, sourceArticleId: original.id, targetLocale: target, requestedBy: userId, promptVersion: TRANSLATE_PROMPT_VERSION })
    .returning({ id: translationJobs.id });

  const queue = bindings().TRANSLATE_QUEUE;
  if (queue) await queue.send({ jobId: job.id });
  else after(() => processTranslationJob(job.id).catch((e) => console.warn(`[translate] ${job.id}: ${e}`)));
  return { jobId: job.id };
}

/** Latest job per target language for a post (admin tabs). */
export async function latestJobs(postId: string | null) {
  if (!postId) return [];
  const rows = await db
    .select({ id: translationJobs.id, targetLocale: translationJobs.targetLocale, status: translationJobs.status, error: translationJobs.error, createdAt: translationJobs.createdAt, articleId: translationJobs.articleId })
    .from(translationJobs)
    .where(eq(translationJobs.postId, postId))
    .orderBy(desc(translationJobs.createdAt))
    .limit(10);
  const seen = new Set<string>();
  return rows.filter((r) => (seen.has(r.targetLocale) ? false : (seen.add(r.targetLocale), true)));
}

async function ask(system: string, user: string, maxOutputTokens: number) {
  const res = await completeJson({ system, user, maxOutputTokens, temperature: 0.2, feature: "article-translation" });
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(res.text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new AiError(`${res.provider} returned invalid JSON`, true);
  }
  return { data, provider: res.provider, model: res.model };
}

const rules = (from: Lang, to: Lang) =>
  [
    `You translate articles of an educational website from ${LANG[from]} into ${LANG[to]}.`,
    "Translate the meaning faithfully and completely; do not summarise, add, explain or drop anything.",
    "Keep the Markdown structure exactly: headings, lists, tables, bold/italic, line breaks, blank lines.",
    "Placeholders like ⟦3⟧ stand for code, links or embeds: copy every placeholder exactly once, unchanged, in the matching place.",
    "Keep names of people, laws, exams and institutions recognisable; numbers stay as numbers.",
  ].join(" ");

async function translateBody(body: string, from: Lang, to: Lang) {
  let provider = "";
  let model = "";
  const out: string[] = [];
  for (const piece of chunk(body, 4000)) {
    const p = protect(piece);
    let text: string | null = null;
    // One retry per piece when placeholders come back broken.
    for (let tryNo = 0; tryNo < 2 && text === null; tryNo++) {
      const r = await ask(`${rules(from, to)} Return JSON: {"text":"<the translated Markdown>"}.`, p.text, 8192);
      provider = r.provider;
      model = r.model;
      text = typeof r.data.text === "string" ? restore(r.data.text, p.tokens) : null;
    }
    if (text === null) throw new AiError("The translation lost links, code or embeds; not saved", false);
    out.push(text.trim());
  }
  return { body: out.join("\n\n"), provider, model };
}

async function uniqueSlug(base: string, locale: string): Promise<string> {
  const root = base || "article";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? root : `${root.slice(0, 76)}-${n}`;
    const [hit] = await db.select({ id: articles.id }).from(articles).where(and(eq(articles.locale, locale), eq(articles.slug, slug)));
    if (!hit) return slug;
  }
  return `${root.slice(0, 70)}-${Date.now().toString(36)}`;
}

/** Runs one job (queue consumer or dev `after`). Never throws for an expected failure: it records it. */
export async function processTranslationJob(jobId: string): Promise<"done" | "failed" | "skipped"> {
  const [job] = await db
    .update(translationJobs)
    .set({ status: "running", startedAt: new Date(), error: null })
    .where(and(eq(translationJobs.id, jobId), eq(translationJobs.status, "queued")))
    .returning();
  if (!job) return "skipped"; // already taken, finished or gone
  const fail = async (error: string) => {
    await db.update(translationJobs).set({ status: "failed", error: error.slice(0, 500), finishedAt: new Date() }).where(eq(translationJobs.id, jobId));
    return "failed" as const;
  };
  try {
    const [src] = await db.select().from(articles).where(eq(articles.id, job.sourceArticleId));
    if (!src) return fail("The original was deleted");
    const from = src.locale as Lang;
    const to = job.targetLocale as Lang;

    const meta = await ask(
      `${rules(from, to)} Return JSON: {"title":"...","excerpt":"...","seoTitle":"...","seoDescription":"..."}; use "" for an empty input field.`,
      JSON.stringify({ title: src.title, excerpt: src.excerpt ?? "", seoTitle: src.seoTitle ?? "", seoDescription: src.seoDescription ?? "" }),
      1024,
    );
    const str = (k: string, max: number) => (typeof meta.data[k] === "string" ? (meta.data[k] as string).trim().slice(0, max) : "");
    const title = str("title", 200);
    if (title.length < 3) return fail("The translation had no title");
    const body = src.body.trim() ? await translateBody(src.body, from, to) : { body: "", provider: meta.provider, model: meta.model };

    // Someone may have written this language by hand meanwhile.
    const [clash] = await db.select({ id: articles.id }).from(articles).where(and(eq(articles.postId, job.postId), eq(articles.locale, to), ne(articles.id, src.id)));
    if (clash) return fail("A version in this language was created meanwhile");

    const id = crypto.randomUUID();
    await db.insert(articles).values({
      id,
      sectionId: src.sectionId,
      categoryId: src.categoryId,
      locale: to,
      translationOf: src.id,
      postId: job.postId,
      translationStatus: "ai_draft",
      basedOnHash: await contentHash(src.title, src.body),
      slug: await uniqueSlug(slugify(title), to),
      title,
      excerpt: str("excerpt", 400) || null,
      body: body.body,
      coverKey: src.coverKey,
      authorId: src.authorId,
      status: "draft",
      seoTitle: str("seoTitle", 200) || null,
      seoDescription: str("seoDescription", 300) || null,
      sourceName: src.sourceName,
      sourceUrl: src.sourceUrl,
      readingMinutes: readingMinutes(body.body),
    });
    await db
      .update(translationJobs)
      .set({ status: "done", articleId: id, provider: body.provider, model: body.model, finishedAt: new Date() })
      .where(eq(translationJobs.id, jobId));
    return "done";
  } catch (err) {
    const wait = queueWait(err, job.createdAt);
    const queue = bindings().TRANSLATE_QUEUE;
    if (wait && queue) {
      // Google's minute is full: people come first, this waits in its queue.
      await db.update(translationJobs).set({ status: "queued" }).where(eq(translationJobs.id, jobId));
      await queue.send({ jobId }, { delaySeconds: wait });
      return "skipped";
    }
    return fail(err instanceof Error ? err.message : String(err));
  }
}
