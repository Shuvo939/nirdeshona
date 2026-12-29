"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { trashItem } from "@/lib/trash";
import { QUOTE_PAGES } from "@/components/social/nav";
import { authorFor } from "@/lib/quotes/link";
import { quoteStarts } from "@/lib/quotes/starts";
import { articles, categories, documents, media, quotes, quoteTags, sections } from "@/lib/db/schema";
import { markTranslationsStale, resolveVersion, type VersionError } from "@/lib/content/posts";
import { refreshNextScheduled } from "@/lib/content/schedule";
import { parseScheduleTime } from "@/lib/content/schedule-time";
import { resolveCoAuthors, setSeries, writeCoAuthors } from "@/lib/content/series";
import { requestTranslation, type RequestError } from "@/lib/content/translate";
import { readingMinutes, slugify } from "@/lib/slug";

/*
 * Content management (editor+). Legal and health need expert review:
 * an editor's "published" becomes "review"; an admin publishing records reviewed_by/at.
 */

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));
const uuidOrNull = z
  .string()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid().nullable());

function refresh() {
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

/* ------------------------------------------------------------------ articles */

const ArticleInput = z.object({
  id: uuidOrNull,
  sectionId: z.uuid("Choose a section"),
  categoryId: uuidOrNull,
  locale: z.enum(["bn", "en"]),
  translationOf: uuidOrNull,
  title: z.string().trim().min(3, "Title is too short").max(200),
  slug: z.string().trim().max(80).optional(),
  excerpt: opt(400),
  body: z.string().max(200_000).default(""),
  coverKey: opt(300),
  seoTitle: opt(200),
  seoDescription: opt(300),
  status: z.enum(["draft", "review", "published", "archived", "scheduled"]),
  // Go-live time for "scheduled" (ISO, from the browser's local time).
  publishAt: z.string().max(40).optional(),
  coAuthors: z.string().max(1000).optional(),
  seriesTitle: opt(120),
  seriesOrder: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(999).nullable()),
});

const VERSION_ERRORS: Record<VersionError, string> = {
  original_missing: "No post with this id",
  self_link: "A post can't be a translation of itself",
  link_to_translation: "That post is itself a translation; link to its original",
  same_language: "The original is in the same language",
  language_taken: "This post already has a version in this language",
  has_translations: "Other versions are linked to this post; unlink them first",
};

export async function saveArticle(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = ArticleInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return { fieldErrors: { slug: "Slug is empty" } };

  const [section] = await db.select().from(sections).where(eq(sections.id, d.sectionId));
  if (!section) return { error: "Section not found" };
  let categoryReview: string | null = null;
  if (d.categoryId) {
    const [cat] = await db.select({ sectionId: categories.sectionId, expertReview: categories.expertReview }).from(categories).where(eq(categories.id, d.categoryId));
    if (!cat || cat.sectionId !== section.id) return { fieldErrors: { categoryId: "Category belongs to another section" } };
    categoryReview = cat.expertReview;
  }
  const clash = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.locale, d.locale), eq(articles.slug, slug), d.id ? ne(articles.id, d.id) : undefined));
  if (clash.length) return { fieldErrors: { slug: "Another post already uses this slug" } };

  const existing = d.id ? (await db.select().from(articles).where(eq(articles.id, d.id)))[0] : undefined;
  if (d.id && !existing) return { error: "Post not found" };

  // Which post this is a version of (explicit link only), and whether the translation is up to date.
  const id = d.id ?? crypto.randomUUID();
  const version = await resolveVersion({ id, locale: d.locale, translationOf: d.translationOf, existing: existing ?? null, reviewed: form.get("translationReviewed") === "on" });
  if ("error" in version) return { fieldErrors: { translationOf: VERSION_ERRORS[version.error] } };

  // A machine draft is never published until a person has checked it.
  if (version.translationStatus === "ai_draft" && (d.status === "published" || d.status === "review")) {
    return { fieldErrors: { translationReviewed: "This is an AI draft. Read it against the original and tick the box before publishing." } };
  }

  // Co-authors must all be real members before anything is saved.
  const authors = d.coAuthors === undefined ? null : await resolveCoAuthors(d.coAuthors, existing?.authorId ?? user.id);
  if (authors?.missing.length) return { fieldErrors: { coAuthors: `No member found: ${authors.missing.join(", ")}` } };

  let goLive: Date | null = null;
  if (d.status === "scheduled") {
    const at = parseScheduleTime(d.publishAt);
    if (at === "missing") return { fieldErrors: { publishAt: "Choose the date and time it goes live" } };
    if (at === "past") return { fieldErrors: { publishAt: "That time has passed; pick a later one or choose Published" } };
    goLive = at;
  }

  let status = d.status;
  let reviewedBy = existing?.reviewedBy ?? null;
  let reviewedAt = existing?.reviewedAt ?? null;
  // Legal and health writing (the category says so; older sections still could) needs an expert.
  if ((status === "published" || status === "scheduled") && (section.requiresExpertReview || !!categoryReview)) {
    if (roleAtLeast(user.role, "admin")) {
      reviewedBy = user.id;
      reviewedAt = new Date();
    } else {
      status = "review"; // needs an admin/expert to publish
    }
  }
  const publishedAt =
    status === "scheduled"
      ? goLive
      : status === "published"
        ? existing?.status === "scheduled" || !existing?.publishedAt
          ? new Date()
          : existing.publishedAt
        : existing?.status === "scheduled"
          ? null
          : (existing?.publishedAt ?? null);

  const values = {
    sectionId: d.sectionId,
    categoryId: d.categoryId,
    locale: d.locale,
    translationOf: d.translationOf,
    ...version,
    slug,
    title: d.title,
    excerpt: d.excerpt,
    body: d.body,
    coverKey: d.coverKey,
    seoTitle: d.seoTitle,
    seoDescription: d.seoDescription,
    status,
    publishedAt,
    reviewedBy,
    reviewedAt,
    readingMinutes: readingMinutes(d.body),
    updatedAt: new Date(),
  };

  if (existing) await db.update(articles).set(values).where(eq(articles.id, id));
  else await db.insert(articles).values({ ...values, id, authorId: user.id });
  if (authors) await writeCoAuthors(id, authors.ids);
  await setSeries(id, d.seriesTitle, d.seriesOrder);
  if (status === "scheduled" || existing?.status === "scheduled") await refreshNextScheduled();
  // The original's text changed: its translations need a look.
  if (existing && (existing.title !== d.title || existing.body !== d.body)) await markTranslationsStale({ id, ...version, title: d.title, body: d.body });

  await logActivity(user.id, d.id ? "article.update" : "article.create", { type: "article", id }, { title: d.title, status });
  refresh();
  return { ok: true, id };
}

/**
 * Expert-review approval (admin+): publishes an article that is waiting in "review" and records
 * who checked it. Editors can't do this for health/legal content.
 */
export async function approveArticle(id: string): Promise<ActionState> {
  const user = await actionUser("admin");
  if (!z.uuid().safeParse(id).success) return { error: "Not found" };
  const [row] = await db.select({ status: articles.status, title: articles.title, publishedAt: articles.publishedAt, translationStatus: articles.translationStatus }).from(articles).where(eq(articles.id, id));
  if (!row) return { error: "Not found" };
  if (row.status !== "review") return { error: "This post is not waiting for review" };
  if (row.translationStatus === "ai_draft") return { error: "This is an unchecked AI draft; open it and mark the translation as checked first" };
  const now = new Date();
  await db
    .update(articles)
    .set({ status: "published", reviewedBy: user.id, reviewedAt: now, publishedAt: row.publishedAt ?? now, updatedAt: now })
    .where(eq(articles.id, id));
  await logActivity(user.id, "article.approve", { type: "article", id }, { title: row.title });
  refresh();
  return { ok: true };
}

export async function deleteArticle(id: string): Promise<ActionState> {
  const user = await actionUser("editor");
  const [row] = await db.select({ title: articles.title }).from(articles).where(eq(articles.id, id));
  if (row && (await trashItem("article", id, user.id))) await logActivity(user.id, "article.trash", { type: "article", id }, { title: row.title });
  refresh();
  return { ok: true };
}

const TRANSLATE_ERRORS: Record<RequestError, string> = {
  not_found: "Post not found",
  same_language: "The original is already in that language",
  exists: "This post already has a version in that language",
  busy: "A draft in that language is already being made",
  not_configured: "No AI provider is configured (GEMINI_API_KEY, DEEPSEEK_API_KEY or GROQ_API_KEY)",
};

/** Ask for an AI draft of an article in the other language (saved as an unpublished draft). */
export async function requestArticleTranslation(id: string, locale: string): Promise<ActionState> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(id).success || (locale !== "bn" && locale !== "en")) return { error: "Not found" };
  const res = await requestTranslation(id, locale, user.id);
  if ("error" in res) return { error: TRANSLATE_ERRORS[res.error] };
  await logActivity(user.id, "article.translate", { type: "article", id }, { locale, jobId: res.jobId });
  revalidatePath("/[lang]/admin/blog", "layout");
  return { ok: true, id: res.jobId };
}

/* ------------------------------------------------------------------ categories */

const CategoryInput = z.object({
  id: uuidOrNull,
  sectionId: z.uuid(),
  parentId: uuidOrNull,
  nameBn: z.string().trim().min(1, "Bangla name is required").max(80),
  nameEn: z.string().trim().min(1, "English name is required").max(80),
  slug: z.string().trim().max(60).optional(),
  descriptionBn: opt(400),
  descriptionEn: opt(400),
  sort: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export async function saveCategory(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = CategoryInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const slug = slugify(d.slug || d.nameEn);
  if (!/^[a-z0-9-]+$/.test(slug)) return { fieldErrors: { slug: "Use English letters, digits and dashes" } };
  const clash = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.sectionId, d.sectionId), eq(categories.slug, slug), d.id ? ne(categories.id, d.id) : undefined));
  if (clash.length) return { fieldErrors: { slug: "Slug already used in this section" } };
  if (d.id && d.parentId === d.id) return { fieldErrors: { parentId: "A category can't be its own parent" } };

  // Addresses the quotes pages use themselves (/quotes/all, …).
  if ((QUOTE_PAGES as readonly string[]).includes(slug)) return { fieldErrors: { slug: "This address is used by the quotes pages" } };
  // A sub-category takes its parent's expert-review rule (legal / health); a top category keeps its own.
  const [parent] = d.parentId ? await db.select({ expertReview: categories.expertReview }).from(categories).where(eq(categories.id, d.parentId)) : [];
  const [own] = d.id ? await db.select({ expertReview: categories.expertReview }).from(categories).where(eq(categories.id, d.id)) : [];
  const expertReview = d.parentId ? (parent?.expertReview ?? null) : (own?.expertReview ?? null);
  const values = { sectionId: d.sectionId, parentId: d.parentId, slug, nameBn: d.nameBn, nameEn: d.nameEn, descriptionBn: d.descriptionBn, descriptionEn: d.descriptionEn, sort: d.sort, isActive: d.isActive, expertReview };
  let id = d.id;
  if (id) await db.update(categories).set(values).where(eq(categories.id, id));
  else [{ id }] = await db.insert(categories).values(values).returning({ id: categories.id });
  await logActivity(user.id, d.id ? "category.update" : "category.create", { type: "category", id: id! }, { slug });
  refresh();
  return { ok: true, id: id! };
}

export async function deleteCategory(id: string): Promise<ActionState> {
  const user = await actionUser("admin");
  const used = await db.select({ id: articles.id }).from(articles).where(eq(articles.categoryId, id)).limit(1);
  if (used.length) return { error: "This category still has posts — move them first or deactivate it." };
  await db.delete(categories).where(eq(categories.id, id));
  await logActivity(user.id, "category.delete", { type: "category", id });
  refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ documents */

const DocumentInput = z
  .object({
    id: uuidOrNull,
    categoryId: uuidOrNull,
    titleBn: z.string().trim().min(2).max(200),
    titleEn: z.string().trim().min(2).max(200),
    slug: z.string().trim().max(80).optional(),
    descriptionBn: opt(600),
    descriptionEn: opt(600),
    fileKey: opt(300),
    sourceUrl: opt(500).pipe(z.url("Must be a full https:// link").nullable()),
    status: z.enum(["draft", "review", "published", "archived"]),
  })
  .refine((d) => d.fileKey || d.sourceUrl, { message: "Upload a file or give an official link", path: ["fileKey"] });

export async function saveDocument(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = DocumentInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const slug = slugify(d.slug || d.titleEn);
  const clash = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.slug, slug), d.id ? ne(documents.id, d.id) : undefined));
  if (clash.length) return { fieldErrors: { slug: "Slug already used" } };

  let fileName: string | null = null;
  let mime: string | null = null;
  let size: number | null = null;
  if (d.fileKey) {
    const [m] = await db.select().from(media).where(eq(media.key, d.fileKey));
    if (!m) return { fieldErrors: { fileKey: "Upload not found" } };
    mime = m.mime;
    size = m.size;
    fileName = `${slug}.${m.key.split(".").pop()}`;
  }
  const values = { categoryId: d.categoryId, slug, titleBn: d.titleBn, titleEn: d.titleEn, descriptionBn: d.descriptionBn, descriptionEn: d.descriptionEn, fileKey: d.fileKey, fileName, mime, size, sourceUrl: d.sourceUrl, status: d.status, updatedAt: new Date() };
  let id = d.id;
  if (id) await db.update(documents).set(values).where(eq(documents.id, id));
  else [{ id }] = await db.insert(documents).values(values).returning({ id: documents.id });
  await logActivity(user.id, d.id ? "document.update" : "document.create", { type: "document", id: id! }, { title: d.titleEn });
  refresh();
  return { ok: true, id: id! };
}

export async function deleteDocument(id: string): Promise<ActionState> {
  const user = await actionUser("editor");
  const [row] = await db.select({ titleEn: documents.titleEn }).from(documents).where(eq(documents.id, id));
  // The file stays in storage while the document is in the bin; erased with it after 30 days.
  if (row && (await trashItem("document", id, user.id))) await logActivity(user.id, "document.trash", { type: "document", id }, { title: row.titleEn });
  refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ quotes */

const QuoteInput = z.object({
  id: uuidOrNull,
  categoryId: uuidOrNull,
  locale: z.enum(["bn", "en"]),
  text: z.string().trim().min(3).max(2000),
  author: z.string().trim().min(1).max(120),
  source: opt(200),
  sourceState: z.enum(["checked", "unsure"]).default("unsure"),
  tags: z.string().default("").transform((v) => [...new Set(v.split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 6)),
  context: opt(1000),
  meaning: opt(1000),
  original: opt(2000),
  translator: opt(120),
  checkedUrl: opt(500).refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "A web address"),
  staffNote: opt(2000),
  status: z.enum(["draft", "review", "published", "archived"]),
});

export async function saveQuote(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = QuoteInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: given, ...rest } = parsed.data;
  if (rest.sourceState === "checked" && !rest.source) return { fieldErrors: { source: "Say where it was found before marking the source as checked" } };
  const tags = rest.tags.length ? (await db.select({ slug: quoteTags.slug }).from(quoteTags).where(inArray(quoteTags.slug, rest.tags))).map((x) => x.slug) : [];
  const values = { ...rest, tags, authorId: await authorFor(db, rest.author, rest.locale) };
  let id = given;
  if (id) {
    // The picture links show has these words on it: new words need a new one (lib/quotes/share-picture.ts).
    const [was] = await db.select({ text: quotes.text, author: quotes.author, source: quotes.source, state: quotes.sourceState }).from(quotes).where(eq(quotes.id, id)).limit(1);
    const same = was && was.text === values.text && was.author === values.author && (was.source ?? "") === (values.source ?? "") && was.state === values.sourceState;
    await db.update(quotes).set({ ...values, ...(!same && { shareImage: null }), ...(values.sourceState === "checked" && was?.state !== "checked" && { checkedAt: new Date(), checkedBy: user.id }) }).where(eq(quotes.id, id));
  }
  else [{ id }] = await db.insert(quotes).values({ ...values, ...(values.sourceState === "checked" && { checkedAt: new Date(), checkedBy: user.id }) }).returning({ id: quotes.id });
  await quoteStarts(db, [id!]);
  await logActivity(user.id, given ? "quote.update" : "quote.create", { type: "quote", id: id! }, { author: values.author });
  refresh();
  return { ok: true, id: id! };
}

export async function deleteQuote(id: string): Promise<ActionState> {
  const user = await actionUser("editor");
  if (await trashItem("quote", id, user.id)) await logActivity(user.id, "quote.trash", { type: "quote", id });
  refresh();
  return { ok: true };
}
