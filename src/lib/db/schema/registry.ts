import { boolean, index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/*
 * Everything on the site that Disha, search and personalisation may know, one row a thing and language,
 * kept in step by itself (lib/registry, docs/DISHA_DATA.md). Nothing is written here by hand.
 */
export const contentIndex = pgTable(
  "content_index",
  {
    /** The connector it came through ("article", "exam", "ict-lesson"). */
    kind: text().notNull(),
    /** Its id in its own table, or its key in the code. */
    ref: text().notNull(),
    locale: text().notNull(),
    /** Written in this language only: also shown to readers of the other. */
    alone: boolean().notNull().default(false),
    /** "all", "member", "pro" (a plan's lesson) or "course:<id>" (bought). What nobody may see is never here. */
    access: text().notNull(),
    title: text().notNull(),
    /** One line under the title. */
    sub: text(),
    /** The words of it, without markup. */
    body: text().notNull().default(""),
    /** Without the language: "/exams/ssc-math-1". */
    path: text().notNull(),
    /** Slugs of the syllabus, to choose by class. */
    level: text(),
    subject: text(),
    chapter: text(),
    /** What it is about, in the feed's own keys: "sub:physics", "lvl:hsc", "w:স্কলারশিপ" (lib/feed). */
    topics: text().array().notNull().default([]),
    /** Written by a member, not by Nirdeshona: linked to, never told as a fact. */
    byMember: boolean().notNull().default(false),
    startsAt: timestamp({ withTimezone: true }),
    /** No longer worth showing after this. */
    endsAt: timestamp({ withTimezone: true }),
    /** The group of files it goes into for the reader's browser ("bn/hsc/physics", lib/help/shard-rules.ts); empty when it isn't given there. */
    shard: text().notNull().default(""),
    /** Of everything above but the shard: nothing is written when it is the same. */
    hash: text().notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.kind, t.ref, t.locale] }), index().on(t.level, t.subject), index().on(t.shard), index().using("gin", t.topics)],
);

/** What changed and waits to be matched. Written by the database itself (triggers, migration 0114), so no code can forget it. */
export const contentChanges = pgTable(
  "content_changes",
  {
    kind: text().notNull(),
    ref: text().notNull(),
    /** One up with every change: a change made while the last one is being read isn't lost. */
    n: integer().notNull().default(1),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.kind, t.ref] })],
);

/** The parts of the starter content already in this database, by the hash of their files (scripts/content/ledger.ts). */
export const contentSeeds = pgTable("content_seeds", {
  part: text().primaryKey(),
  hash: text().notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** How each connector is doing, for the admin's page. */
export const contentSync = pgTable("content_sync", {
  kind: text().primaryKey(),
  /** Things at the source, and those of them in the index, when last compared as a whole. */
  source: integer().notNull().default(0),
  known: integer().notNull().default(0),
  /** What the last full comparison had to put right. */
  fixed: integer().notNull().default(0),
  problem: text(),
  matchedAt: timestamp({ withTimezone: true }),
  changedAt: timestamp({ withTimezone: true }),
});

/**
 * The public files Disha answers from in the reader's browser, one row a file (lib/help/shards.ts). The files are
 * in the media bucket under disha/<hash>.json; without a bucket (a computer at home) their text is kept here.
 */
export const dishaShards = pgTable(
  "disha_shards",
  {
    /** Of the file's text, and its name: what changed has a new one. */
    hash: text().primaryKey(),
    /** "bn/hsc/physics" */
    grp: text().notNull(),
    /** Slug or id of the chapter when the group is split by chapter. */
    chapter: text(),
    /** Things in it, and its size compressed. */
    n: integer().notNull(),
    bytes: integer().notNull(),
    body: text(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.grp)],
);
