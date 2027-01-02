import { sql } from "drizzle-orm";
import { boolean, doublePrecision, index, integer, jsonb, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
    status: text().notNull().default("live"), // live | hidden | pending (waits for approval) | filling (made beforehand, still being checked)
    provider: text(),
    model: text(),
    uses: integer().notNull().default(0),
    helped: integer().notNull().default(0), // readers' "helpful"
    unhelpful: integer().notNull().default(0),
    /** Other ways of asking the same thing. */
    aliases: text().array().notNull().default([]),
    /** Looked at before everything else Disha knows: a correction of a wrong answer. */
    first: boolean().notNull().default(false),
    /** Pass the question to a person instead of answering. */
    human: boolean().notNull().default(false),
    /** Not used after this (a date, an offer). */
    expiresAt: timestamp({ withTimezone: true }),
    /** What the question and its other wordings are found by (lib/help/same). */
    keys: text().array().notNull().default([]),
    /** 1 = checked a second time, or written by a person: close questions may use it. 0 = only the very same question. */
    checked: smallint().notNull().default(0),
    /** The second check: want (asked again), sent (in a batch), failed, unsure. */
    checking: text().$type<"want" | "sent" | "failed" | "unsure">(),
    /** The same answer told another way: simple, points:5, example … */
    forms: jsonb().$type<Record<string, string>>().notNull().default({}),
    /** How to work out the same sum with other numbers. */
    rule: jsonb().$type<{ formula: string; unit: string; how: string }>(),
    /** What it was written from ("article:<id>", "question:<id>"): changed, the answer is checked again. */
    basis: text().array().notNull().default([]),
    /** Where to read more. */
    sources: jsonb().$type<{ title: string; path: string }[]>().notNull().default([]),
    /** Written from something not everybody may open ("course:<id>", "ict"): only for those who may. */
    access: text(),
    /** Slugs of the syllabus when known; else read from its words (lib/registry). */
    level: text(),
    subject: text(),
    chapter: text(),
    /** Made beforehand (lib/help/fill): which topic it belongs to, "ssc/physics/গতি", or what it was written from, "content:article:<id>@<mark>". */
    fill: text(),
    /** Why a check held it back, for the editor. */
    note: text(),
    trashedAt: timestamp({ withTimezone: true }),
    trashedBy: text(),
    editedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.locale, t.norm), index().on(t.status, t.updatedAt), index("sathi_answers_keys_idx").using("gin", t.keys), index("sathi_answers_checking_idx").on(t.updatedAt).where(sql`checking = 'want'`)],
);

/** A new question being answered by AI right now, so that people asking it at the same moment wait for one answer. */
export const dishaWorking = pgTable("disha_working", {
  key: text().primaryKey(),
  until: timestamp({ withTimezone: true }).notNull(),
});

/**
 * One row per answer Disha gave, without who asked: where the answer came from, how long it took and
 * whether it helped. The question is kept with personal details removed, and not at all for small talk.
 * `ratedBy` is a keyed hash, so two people's "no" can be told apart but not who they are. Erased with age.
 */
export const dishaReplies = pgTable(
  "disha_replies",
  {
    id: uuid().primaryKey(),
    locale: text().notNull(),
    query: text(), // normalised
    source: text().notNull(), // AgentReply["source"], or "error"
    sourceId: text(), // kb:<id> | help:<slug> | learned:<uuid>
    topic: text().notNull().default("other"), // lib/help/topics
    page: text(), // where it was asked, without anything personal in the address
    member: boolean().notNull().default(false),
    ms: integer().notNull().default(0),
    error: text(),
    model: text(),
    version: text(), // prompt version
    rating: smallint(), // 1 helped, -1 didn't
    ratedBy: text(),
    chatRating: smallint(), // the whole conversation, asked now and then
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.sourceId), index().on(t.rating, t.createdAt)],
);

export type FillStep = "write" | "check" | "sample" | "again" | "done" | "failed";
/** One batch of answers made beforehand (lib/help/fill): written, checked, sampled, live. */
export const dishaFills = pgTable("disha_fills", {
  id: uuid().primaryKey().defaultRandom(),
  n: integer().notNull().unique(),
  step: text().$type<FillStep>().notNull().default("write"),
  /** What was asked for: the topic's key and which round of questions on it. */
  items: jsonb().$type<{ key: string; round: number }[]>().notNull(),
  tries: smallint().notNull().default(0),
  made: integer().notNull().default(0),
  /** Went live, and went to an editor. */
  kept: integer().notNull().default(0),
  doubt: integer().notNull().default(0),
  sampled: integer().notNull().default(0),
  wrong: integer().notNull().default(0),
  /** What it cost so far, reckoned from the tokens. */
  usd: doublePrecision().notNull().default(0),
  note: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  doneAt: timestamp({ withTimezone: true }),
});

export type ReportNote = { by: string; at: string; text: string };

/** "Not helpful" with a reason, or a report: what the reader chose to send, and how it was settled. */
export const dishaReports = pgTable(
  "disha_reports",
  {
    id: uuid().primaryKey().defaultRandom(),
    // No foreign key: replies are erased by age on their own.
    replyId: uuid(),
    /** Empty for a guest, and emptied when the account is deleted. */
    userId: text().references(() => users.id, { onDelete: "set null" }),
    locale: text().notNull(),
    reason: text().notNull(), // lib/help/report-rules REASONS
    question: text().notNull(),
    norm: text().notNull(), // the same problem from several people is one line in the admin
    answer: text().notNull(),
    /** Earlier messages, only when the reader ticked the box. */
    before: jsonb().$type<{ role: "user" | "agent"; text: string }[]>(),
    comment: text(),
    expected: text(),
    source: text(),
    sourceId: text(),
    model: text(),
    version: text(),
    page: text(),
    /** The credits the answer took (key in credit_charges), to give back when the report is right. */
    receipt: text(),
    refunded: integer().notNull().default(0),
    status: text().$type<"new" | "looking" | "fixed" | "rejected">().notNull().default("new"),
    assignedTo: text().references(() => users.id, { onDelete: "set null" }),
    notes: jsonb().$type<ReportNote[]>().notNull().default([]),
    /** What the team wrote back to the reader. */
    reply: text(),
    decidedBy: text().references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.replyId), index().on(t.status, t.createdAt), index().on(t.locale, t.norm), index().on(t.userId)],
);

/**
 * How Disha behaves (greeting, first questions, manner, topics it leaves alone) and its settings, one row per
 * version. A behaviour waits as "draft", is tested, then goes live; what was live before stays as "old" and can be
 * brought back. The shape of `data` and the parts nobody can switch off: lib/help/behaviour-rules.ts.
 */
export const dishaConfig = pgTable(
  "disha_config",
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: text().$type<"behaviour" | "settings">().notNull(),
    status: text().$type<"draft" | "live" | "old">().notNull(),
    version: integer().notNull(), // counts up per kind; a draft holds the number it will get
    data: jsonb().$type<unknown>().notNull(),
    note: text(),
    by: text().references(() => users.id, { onDelete: "set null" }),
    publishedAt: timestamp({ withTimezone: true }),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("disha_config_one_live").on(t.kind, t.status).where(sql`${t.status} in ('draft', 'live')`), uniqueIndex().on(t.kind, t.version)],
);

/** A question whose answer is checked again before a change goes live. A corrected report adds its own. */
export const dishaTests = pgTable(
  "disha_tests",
  {
    id: uuid().primaryKey().defaultRandom(),
    locale: text().notNull(),
    question: text().notNull(),
    norm: text().notNull(),
    as: text().$type<"guest" | "free" | "pro">().notNull().default("guest"),
    path: text().notNull().default("/"),
    /** Where the answer should come from (lib/help/disha-admin SOURCES); null = anything but "no answer". */
    expectSource: text(),
    /** The very entry it should come from ("learned:<id>"). */
    expectId: text(),
    /** Words the answer must have. */
    includes: text().array().notNull().default([]),
    reportId: uuid(),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    trashedAt: timestamp({ withTimezone: true }),
    trashedBy: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.trashedAt, t.createdAt), uniqueIndex("disha_tests_same").on(t.locale, t.norm, t.as, t.path).where(sql`${t.trashedAt} is null`)],
);

export type DishaTestResult = { test: string; question: string; as: string; path: string; ok: boolean; why: string | null; source: string; sourceId: string | null; answer: string; ms: number; usd: number };

/** One run of the saved questions; the next run is compared with it. */
export const dishaTestRuns = pgTable(
  "disha_test_runs",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** The draft behaviour was tried, not the live one. */
    draft: boolean().notNull().default(false),
    version: integer(),
    /** AI was really asked. */
    withAi: boolean().notNull().default(false),
    total: integer().notNull(),
    results: jsonb().$type<DishaTestResult[]>().notNull().default([]),
    by: text().references(() => users.id, { onDelete: "set null" }),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.startedAt)],
);

/**
 * A member's conversations with Disha (lib/help/chats), so they are there on every device. Only theirs:
 * nobody else and no admin page reads them, photos aren't in them, and an exported account has them.
 */
export const dishaChats = pgTable(
  "disha_chats",
  {
    id: uuid().primaryKey(), // made by the browser
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text().notNull(),
    subject: text().notNull().default("other"), // lib/help/chat-subject
    msgs: jsonb().$type<Record<string, unknown>[]>().notNull(),
    /** Kept at the top of their list, and never the one that makes room for a new one. */
    pinnedAt: timestamp({ withTimezone: true }),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.updatedAt), index().on(t.trashedAt)],
);
