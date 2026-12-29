import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer, jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./auth";
import { courseLessons, courses } from "./course";
import { forumThreads } from "./forum";

/*
 * Knowledge layer: sections (/education, /health, /perspective, /legal, /documents, /quotes),
 * categories inside them, articles, downloadable documents and quotes.
 * Every row that readers see carries a locale ("bn" | "en").
 */

export const sectionKind = pgEnum("section_kind", ["knowledge", "resource", "quotes"]);
// "scheduled": goes live by itself at published_at (lib/content/schedule.ts); never shown before.
export const publishStatus = pgEnum("publish_status", ["draft", "review", "published", "archived", "scheduled"]);
export const commentStatus = pgEnum("comment_status", ["visible", "hidden", "deleted"]);

export const sections = pgTable("sections", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  kind: sectionKind().notNull().default("knowledge"),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
  taglineBn: text(),
  taglineEn: text(),
  icon: text(), // lucide icon name
  sort: smallint().notNull().default(0),
  isActive: boolean().notNull().default(true),
  // Legal and health content must be reviewed by a qualified person before publishing.
  requiresExpertReview: boolean().notNull().default(false),
});

export const categories = pgTable(
  "categories",
  {
    id: uuid().primaryKey().defaultRandom(),
    sectionId: uuid()
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    parentId: uuid().references((): AnyPgColumn => categories.id, { onDelete: "set null" }),
    slug: text().notNull(),
    nameBn: text().notNull(),
    nameEn: text().notNull(),
    descriptionBn: text(),
    descriptionEn: text(),
    sort: smallint().notNull().default(0),
    isActive: boolean().notNull().default(true),
    /**
     * "legal" or "health": posts here need an admin's (expert's) review before they go live and
     * show that disclaimer. Sub-categories carry their parent's value (set when they are made).
     */
    expertReview: text(),
  },
  (t) => [uniqueIndex().on(t.sectionId, t.slug)],
);

export const media = pgTable(
  "media",
  {
    id: uuid().primaryKey().defaultRandom(),
    bucket: text().notNull(), // "public" | "private"
    key: text().notNull().unique(),
    mime: text().notNull(),
    size: integer().notNull(),
    width: integer(),
    height: integer(),
    alt: text(),
    uploadedBy: text().references(() => users.id, { onDelete: "set null" }),
    // Image check for member uploads (lib/moderation/image.ts): ok | review | unchecked; null = staff upload.
    moderation: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.uploadedBy)],
);

/*
 * A post is the language-independent identity of a piece of writing; each `articles` row is one
 * language version of it (unique per post and locale). By convention a post's id is the id of its
 * original version, so threads and counters keyed on that id keep working.
 */
export const posts = pgTable("posts", {
  id: uuid().primaryKey().defaultRandom(),
  originalLocale: text().notNull().default("bn"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** original: written in this language · human: translated/reviewed by a person · ai_draft: machine draft, never auto-published · needs_review: the original changed since. */
export const translationStatus = pgEnum("translation_status", ["original", "human", "ai_draft", "needs_review"]);

/** A series: posts meant to be read in order ("Part 1, 2, 3"), in either language. */
export const series = pgTable("series", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  titleBn: text().notNull(),
  titleEn: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: uuid().primaryKey().defaultRandom(),
    sectionId: uuid()
      .notNull()
      .references(() => sections.id),
    categoryId: uuid().references(() => categories.id, { onDelete: "set null" }),
    locale: text().notNull().default("bn"),
    // Links the Bangla and English versions of the same article.
    translationOf: uuid().references((): AnyPgColumn => articles.id, { onDelete: "set null" }),
    // The post this is a version of (null until scripts/backfill-posts.ts has run on old rows).
    postId: uuid().references(() => posts.id, { onDelete: "set null" }),
    translationStatus: translationStatus().notNull().default("original"),
    // contentHash() of the original's title + body when this translation was last brought up to date.
    basedOnHash: text(),
    slug: text().notNull(),
    title: text().notNull(),
    excerpt: text(),
    body: text().notNull().default(""), // Markdown
    coverKey: text(),
    authorId: text().references(() => users.id, { onDelete: "set null" }),
    status: publishStatus().notNull().default("draft"),
    publishedAt: timestamp({ withTimezone: true }),
    readingMinutes: smallint().notNull().default(1),
    views: integer().notNull().default(0),
    seoTitle: text(),
    seoDescription: text(),
    reviewedBy: text().references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp({ withTimezone: true }),
    // Blog workflow: when the writer sent it for review, and the editor's note when it was sent back.
    submittedAt: timestamp({ withTimezone: true }),
    reviewNote: text(),
    // Republished writing (e.g. a Facebook post, with the author's permission): credit and link.
    sourceName: text(),
    sourceUrl: text(),
    // Part of a series, at this position (1, 2, 3…).
    seriesId: uuid().references(() => series.id, { onDelete: "set null" }),
    seriesOrder: smallint(),
    // Recycle bin (lib/trash): set when moved to the bin; the row is archived meanwhile and
    // trashedFrom keeps its status to put back on restore. Purged after 30 days.
    trashedAt: timestamp({ withTimezone: true }),
    trashedBy: text().references(() => users.id, { onDelete: "set null" }),
    trashedFrom: publishStatus(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex().on(t.locale, t.slug),
    index().on(t.seriesId, t.seriesOrder),
    uniqueIndex().on(t.postId, t.locale),
    index().on(t.authorId, t.status),
    index().on(t.sectionId, t.status, t.publishedAt),
    index().on(t.categoryId, t.status),
  ],
);

/** queued → running → done (a draft version was created) | failed (error kept; the editor can retry). */
export const translationJobStatus = pgEnum("translation_job_status", ["queued", "running", "done", "failed"]);

/**
 * An editor's request for an AI draft of a post in another language. The draft is saved as a new
 * `articles` row with translation_status 'ai_draft' and status 'draft' — never published by itself.
 * Provider, model and prompt version are kept for every draft.
 */
export const translationJobs = pgTable(
  "translation_jobs",
  {
    id: uuid().primaryKey().defaultRandom(),
    postId: uuid()
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    sourceArticleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    targetLocale: text().notNull(),
    status: translationJobStatus().notNull().default("queued"),
    // The draft it produced.
    articleId: uuid().references(() => articles.id, { onDelete: "set null" }),
    provider: text(),
    model: text(),
    promptVersion: text(),
    error: text(),
    requestedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp({ withTimezone: true }),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.postId, t.targetLocale, t.createdAt)],
);

export const tags = pgTable("tags", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
});

export const articleTags = pgTable(
  "article_tags",
  {
    articleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    tagId: uuid()
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.tagId] })],
);

/*
 * Comments on an article (the Bangla and English versions share one thread: rows are written
 * to the original article) or on a course lesson (its Q&A). Exactly one target is set.
 */
export const comments = pgTable(
  "comments",
  {
    id: uuid().primaryKey().defaultRandom(),
    articleId: uuid().references(() => articles.id, { onDelete: "cascade" }),
    lessonId: uuid().references(() => courseLessons.id, { onDelete: "cascade" }),
    // A question or group post in the community.
    threadId: uuid().references(() => forumThreads.id, { onDelete: "cascade" }),
    // A question about a whole course (a lesson's own questions use lessonId).
    courseId: uuid().references(() => courses.id, { onDelete: "cascade" }),
    // A quote (/quotes).
    quoteId: uuid().references((): AnyPgColumn => quotes.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid().references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
    // Who a reply answers (shown as "@Name"); the reply itself hangs off the top comment.
    mentionUserId: text().references(() => users.id, { onDelete: "set null" }),
    // Language it was written in; readers of the other language see a stored translation.
    locale: text().notNull().default("bn"),
    body: text().notNull(),
    status: commentStatus().notNull().default("visible"),
    // When the writer deleted it (status 'deleted'): it stays in their bin for 30 days.
    deletedAt: timestamp({ withTimezone: true }),
    editedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.articleId, t.createdAt),
    index().on(t.lessonId, t.createdAt),
    index().on(t.status, t.createdAt),
    index().on(t.userId, t.createdAt),
    index().on(t.threadId, t.createdAt),
    index().on(t.courseId, t.createdAt),
    index().on(t.quoteId, t.createdAt),
    check("comments_one_target", sql`num_nonnulls(${t.articleId}, ${t.lessonId}, ${t.threadId}, ${t.courseId}, ${t.quoteId}) = 1`),
  ],
);

export const reactionKind = pgEnum("reaction_kind", ["like", "love", "helpful", "haha", "wow", "sad"]);

/** One reaction per reader per article (changing it replaces the old one). */
export const articleReactions = pgTable(
  "article_reactions",
  {
    articleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: reactionKind().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.userId] }), index().on(t.articleId, t.kind)],
);

/** One reaction per reader per comment. */
export const commentReactions = pgTable(
  "comment_reactions",
  {
    commentId: uuid()
      .notNull()
      .references(() => comments.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: reactionKind().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] }), index().on(t.commentId, t.kind)],
);

/** Machine translation of a comment, made once on first view and reused for every reader. */
export const commentTranslations = pgTable(
  "comment_translations",
  {
    commentId: uuid()
      .notNull()
      .references(() => comments.id, { onDelete: "cascade" }),
    locale: text().notNull(),
    body: text().notNull(),
    provider: text().notNull(),
    model: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.locale] })],
);

/** A reader flagged a comment for the moderators (one report per reader per comment). */
export const commentReports = pgTable(
  "comment_reports",
  {
    commentId: uuid()
      .notNull()
      .references(() => comments.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text().notNull(),
    note: text(),
    resolved: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] }), index().on(t.resolved, t.createdAt)],
);

/** Saved articles ("bookmarks") shown on the dashboard. */
export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    articleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.articleId] })],
);

/** /documents — forms, templates and papers people download. */
export const documents = pgTable(
  "documents",
  {
    id: uuid().primaryKey().defaultRandom(),
    categoryId: uuid().references(() => categories.id, { onDelete: "set null" }),
    slug: text().notNull().unique(),
    titleBn: text().notNull(),
    titleEn: text().notNull(),
    descriptionBn: text(),
    descriptionEn: text(),
    fileKey: text(), // R2 key (public bucket)
    fileName: text(),
    mime: text(),
    size: integer(),
    sourceUrl: text(), // official source, when the file is hosted by the government
    downloads: integer().notNull().default(0),
    status: publishStatus().notNull().default("draft"),
    // Recycle bin (lib/trash): set when moved to the bin; the row is archived meanwhile and
    // trashedFrom keeps its status to put back on restore. Purged after 30 days.
    trashedAt: timestamp({ withTimezone: true }),
    trashedBy: text().references(() => users.id, { onDelete: "set null" }),
    trashedFrom: publishStatus(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.categoryId, t.status)],
);

/** Someone whose words are in the quotes. Quotes keep the name as it was typed (`quotes.author`) too. */
export const quoteAuthors = pgTable(
  "quote_authors",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** The page's address: /quotes/authors/<slug>. */
    slug: text().notNull().unique(),
    nameBn: text().notNull().default(""),
    nameEn: text().notNull().default(""),
    /** Other spellings that mean the same person (lib/quotes/authors.ts compares them). */
    aliases: text().array().notNull().default(sql`'{}'::text[]`),
    bioBn: text(),
    bioEn: text(),
    /** Years; negative is BC. The day is "MM-DD" and only there when it is known. */
    bornYear: integer(),
    bornDay: text(),
    diedYear: integer(),
    diedDay: text(),
    /** Only a picture whose licence is known; without one the first letter stands in. */
    photoUrl: text(),
    photoCredit: text(),
    /** Known for their faith or politics: reading them teaches the site nothing about a reader (lib/quotes/quiet.ts). */
    quiet: boolean().notNull().default(false),
    /** A spelling that turned out to be someone already here: its address leads to that author. */
    mergedInto: uuid(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.bornDay), index().on(t.diedDay)],
);

export const quoteAuthorFollows = pgTable(
  "quote_author_follows",
  {
    authorId: uuid()
      .notNull()
      .references(() => quoteAuthors.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.authorId, t.userId] }), index().on(t.userId)],
);

/** What a quote is about, beside its one main topic (courage, friendship). `quotes.tags` holds the slugs. */
export const quoteTags = pgTable("quote_tags", {
  slug: text().primaryKey(),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
});

/** Fonts for quote pictures added in the admin, beside those in code (lib/quotes/studio/catalog.ts). */
export const quoteFonts = pgTable("quote_fonts", {
  id: text().primaryKey(),
  nameBn: text().notNull(),
  nameEn: text().notNull(),
  kind: text().$type<"poster" | "hand" | "script" | "book" | "modern" | "old">().notNull(),
  fileKey: text().notNull(),
  maker: text().notNull(),
  licence: text().notNull(),
  /** Where the licence can be read, or the permission. */
  proof: text().notNull(),
  /** Percent: line height and size on the body. */
  line: integer().notNull().default(145),
  scale: integer().notNull().default(100),
  /** What the test in the admin's browser found; a font is on only after a clean one. */
  test: jsonb().$type<{ missing: string[]; loose: string[]; alike: string[] }>(),
  isOn: boolean().notNull().default(false),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** /quotes — বাণী, উক্তি, কবিতার পঙক্তি. */
export const quotes = pgTable(
  "quotes",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** The number in the quote's address: 16 decimal digits, and small enough for a JavaScript number. */
    no: bigint({ mode: "number" }).notNull().unique().default(sql`(1000000000000000 + floor(random() * 8000000000000000))::bigint`),
    categoryId: uuid().references(() => categories.id, { onDelete: "set null" }),
    locale: text().notNull().default("bn"),
    text: text().notNull(),
    author: text().notNull(),
    source: text(),
    authorId: uuid().references(() => quoteAuthors.id, { onDelete: "set null" }),
    tags: text().array().notNull().default(sql`'{}'::text[]`),
    /** "checked": someone found it in the source itself; "unsure": widely repeated, and shown so. */
    sourceState: text().$type<"checked" | "unsure">().notNull().default("unsure"),
    /** Optional: when and why it was said, what it means in plain words, the original and who translated it. */
    context: text(),
    meaning: text(),
    original: text(),
    translator: text(),
    /** Where the source was looked up, by whom and when; shown on the quote's own page once it is "checked". */
    checkedUrl: text(),
    checkedAt: timestamp({ withTimezone: true }),
    checkedBy: text().references(() => users.id, { onDelete: "set null" }),
    /** For staff only: what is doubtful about it. */
    staffNote: text(),
    /** Sent in by a member: waits with status "review" until staff decide. `reviewNote` is what they were told. */
    submittedBy: text().references(() => users.id, { onDelete: "set null" }),
    reviewNote: text(),
    /** The share picture (R2 key or address), drawn from the text; cleared when the text changes. */
    shareImage: text(),
    status: publishStatus().notNull().default("draft"),
    // Recycle bin (lib/trash): set when moved to the bin; the row is archived meanwhile and
    // trashedFrom keeps its status to put back on restore. Purged after 30 days.
    trashedAt: timestamp({ withTimezone: true }),
    trashedBy: text().references(() => users.id, { onDelete: "set null" }),
    trashedFrom: publishStatus(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.locale, t.status), index().on(t.authorId), index().on(t.submittedBy)],
);

/** A reader's reaction to a quote (one per reader). A plain like from before reactions is kind "like". */
export const quoteLikes = pgTable(
  "quote_likes",
  {
    quoteId: uuid()
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: reactionKind().notNull().default("like"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.quoteId, t.userId] }), index().on(t.userId)],
);

/** A reader's own named folder of quotes. Private until they share it; deleted ones wait in their Trash. */
export const quoteCollections = pgTable(
  "quote_collections",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    isPublic: boolean().notNull().default(false),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.updatedAt)],
);

export const quoteCollectionItems = pgTable(
  "quote_collection_items",
  {
    collectionId: uuid()
      .notNull()
      .references(() => quoteCollections.id, { onDelete: "cascade" }),
    quoteId: uuid()
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.quoteId] }), index().on(t.quoteId)],
);

/** The quote of each day (Asia/Dhaka), per language: written once the day is chosen, by staff ahead of time or by itself. */
export const quoteDays = pgTable(
  "quote_days",
  {
    day: date().notNull(),
    locale: text().notNull(),
    quoteId: uuid()
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    /** Chosen by a person (admin), not by turn. */
    planned: boolean().notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.day, t.locale] })],
);

/** Quotes a reader saved to their collection. */
export const quoteSaves = pgTable(
  "quote_saves",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    quoteId: uuid()
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.quoteId] })],
);
