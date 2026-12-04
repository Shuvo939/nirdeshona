import {
  boolean,
  index,
  integer,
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

import { users } from "./auth";

/*
 * Knowledge layer: sections (/education, /health, /perspective, /legal, /documents, /quotes),
 * categories inside them, articles, downloadable documents and quotes.
 * Every row that readers see carries a locale ("bn" | "en").
 */

export const sectionKind = pgEnum("section_kind", ["knowledge", "resource", "quotes"]);
export const publishStatus = pgEnum("publish_status", ["draft", "review", "published", "archived"]);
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
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.uploadedBy)],
);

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
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex().on(t.locale, t.slug),
    index().on(t.sectionId, t.status, t.publishedAt),
    index().on(t.categoryId, t.status),
  ],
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

export const comments = pgTable(
  "comments",
  {
    id: uuid().primaryKey().defaultRandom(),
    articleId: uuid()
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid().references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
    body: text().notNull(),
    status: commentStatus().notNull().default("visible"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.articleId, t.createdAt), index().on(t.status, t.createdAt), index().on(t.userId)],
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
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.categoryId, t.status)],
);

/** /quotes — বাণী, উক্তি, কবিতার পঙক্তি. */
export const quotes = pgTable(
  "quotes",
  {
    id: uuid().primaryKey().defaultRandom(),
    categoryId: uuid().references(() => categories.id, { onDelete: "set null" }),
    locale: text().notNull().default("bn"),
    text: text().notNull(),
    author: text().notNull(),
    source: text(),
    status: publishStatus().notNull().default("draft"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.locale, t.status)],
);
