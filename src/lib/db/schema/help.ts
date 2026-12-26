import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Help centre (Step 17). Short how-to articles per language, grouped by topic, found by search
 * (with Bangla/English synonyms in `keywords`) and by the no-LLM assistant. Every save keeps the
 * previous text in help_article_versions. Readers answer "was this helpful?" (no personal data),
 * and searches are logged without who searched, so editors can see what people can't find.
 */

export const helpArticles = pgTable(
  "help_articles",
  {
    id: uuid().primaryKey().defaultRandom(),
    locale: text().notNull().default("bn"),
    slug: text().notNull(),
    topic: text().notNull().default("start"), // start | account | exams | courses | community | plans | tools
    title: text().notNull(),
    summary: text(),
    body: text().notNull(),
    keywords: text().array().notNull().default([]),
    status: text().notNull().default("published"), // draft | published
    sort: integer().notNull().default(0),
    version: integer().notNull().default(1),
    views: integer().notNull().default(0),
    helpfulYes: integer().notNull().default(0),
    helpfulNo: integer().notNull().default(0),
    updatedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.locale, t.slug), index().on(t.locale, t.status, t.topic)],
);

export const helpArticleVersions = pgTable(
  "help_article_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    articleId: uuid()
      .notNull()
      .references(() => helpArticles.id, { onDelete: "cascade" }),
    version: integer().notNull(),
    title: text().notNull(),
    summary: text(),
    body: text().notNull(),
    keywords: text().array().notNull().default([]),
    editedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.articleId, t.version)],
);

/** "Was this helpful?" answers; a "no" may carry a short note. No user or IP is stored. */
export const helpFeedback = pgTable(
  "help_feedback",
  {
    id: uuid().primaryKey().defaultRandom(),
    articleId: uuid()
      .notNull()
      .references(() => helpArticles.id, { onDelete: "cascade" }),
    helpful: boolean().notNull(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.articleId, t.createdAt)],
);

/** "Was this helpful?" on a documentation page (content/docs: pages are files, so keyed by path). No user or IP. */
export const docFeedback = pgTable(
  "doc_feedback",
  {
    id: uuid().primaryKey().defaultRandom(),
    locale: text().notNull(),
    path: text().notNull(),
    helpful: boolean().notNull(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.path, t.createdAt)],
);

/** What people searched for in help (and the assistant), and how many answers they got. */
export const helpSearches = pgTable(
  "help_searches",
  {
    id: uuid().primaryKey().defaultRandom(),
    locale: text().notNull(),
    query: text().notNull(),
    results: integer().notNull(),
    source: text().notNull().default("search"), // search | assistant
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.results, t.createdAt)],
);

/*
 * Disha's learned answers: questions its knowledge and the help articles didn't answer. The first
 * time, an AI model writes a few versions of the answer; after that the same (or a close) question
 * is answered from here, rotating the versions, with no AI call. Editors can correct, add, hide or
 * delete them in Admin → Disha answers; a hand-written or edited entry is source "admin".
 */
export const sathiAnswers = pgTable(
  "sathi_answers",
  {
    id: uuid().primaryKey().defaultRandom(),
    locale: text().notNull(), // bn | en
    question: text().notNull(), // as asked (personal details removed)
    norm: text().notNull(), // normalised question, for exact matches
    keywords: text().array().notNull().default([]), // extra words that should find it
    answers: jsonb().$type<string[]>().notNull(), // versions of the answer (Markdown), shown in turn
    kind: text().notNull().default("help"), // help (about Nirdeshona) | study (general knowledge)
    source: text().notNull().default("ai"), // ai | admin
    status: text().notNull().default("live"), // live | hidden
    provider: text(),
    model: text(),
    uses: integer().notNull().default(0),
    editedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.locale, t.norm), index().on(t.status, t.updatedAt)],
);
