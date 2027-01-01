import { date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import type { LessonPart } from "@/lib/ict/left";

import { users } from "./auth";

/*
 * What a learner does in the courses whose lessons live in code (lib/course-kit), one set of tables for all of
 * them: `course` is the kit's id ("eng2"). HSC ICT came first and keeps its own ict_* tables.
 */

/** One row per learner and lesson or unit check ("m5/tense-signals", "m5/test"). */
export const kitProgress = pgTable(
  "kit_progress",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    course: text().notNull(),
    lesson: text().notNull(),
    done: timestamp({ withTimezone: true }),
    bestScore: integer().notNull().default(0),
    lastScore: integer().notNull().default(0),
    total: integer().notNull().default(0),
    tries: integer().notNull().default(0),
    /** The latest attempt's answers, so a reload shows them marked. */
    answers: jsonb().$type<unknown[] | null>(),
    /** Every attempt's score, newest last (at most 30). */
    history: jsonb().$type<{ s: number; t: number; at: string }[]>().notNull().default([]),
    /** What was tried inside the lesson (lib/ict/left.ts PARTS). */
    parts: jsonb().$type<LessonPart[] | null>(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.course, t.lesson] }), index().on(t.course, t.lesson)],
);

/** How much a learner did in a course on a day, by kind (lesson | check | lab | run | challenge | tutor). */
export const kitActivity = pgTable(
  "kit_activity",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    course: text().notNull(),
    day: date().notNull(),
    kind: text().notNull(),
    count: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.course, t.day, t.kind] })],
);

/** Challenges finished in a course, with the best result. */
export const kitPasses = pgTable(
  "kit_passes",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    course: text().notNull(),
    challenge: text().notNull(),
    best: integer().notNull().default(0),
    passedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.course, t.challenge] })],
);

/** What a learner set for a course (lib/ict/prefs) and the lessons they bookmarked. */
export const kitPrefs = pgTable(
  "kit_prefs",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    course: text().notNull(),
    settings: jsonb().$type<Record<string, unknown>>().notNull().default({}),
    marks: jsonb().$type<Record<string, { tag: string; at: string }>>().notNull().default({}),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.course] })],
);

/** One set in a paper. `self`: the marks the learner gave their own writing afterwards, by the checklist. */
export type PaperMark = { right: number; total: number; score: number | null; marks: number; self?: number; /** The points the learner ticked in a question in parts (lib/course-kit/parts-set.ts). */ ticks?: string[] };

/**
 * A paper a learner sat in a course: a unit's check in the exam hall, a model test, an exam of their own. Which sets it has, what was
 * written and what came of it; the texts and answers stay in the course's files (lib/course-kit/papers.ts).
 */
export const kitPapers = pgTable(
  "kit_papers",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    course: text().notNull(),
    /** check | model | own | mistakes */
    kind: text().notNull(),
    /** What it belongs to: "m5/test", "model/01"; null for an exam of one's own. */
    ref: text(),
    title: text().notNull().default(""),
    sets: jsonb().$type<string[]>().notNull(),
    /** Results after each question or at the end. */
    show: text().notNull().default("end"),
    /** Of questions in parts only these are asked ("first": ক and খ, "last": গ and ঘ); null = all. */
    asked: text(),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** The server's clock decides; null = no time limit. */
    expiresAt: timestamp({ withTimezone: true }),
    given: jsonb().$type<Record<string, string[]>>().notNull().default({}),
    /** Marked "look at it again later". */
    flags: jsonb().$type<string[]>().notNull().default([]),
    savedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp({ withTimezone: true }),
    result: jsonb().$type<Record<string, PaperMark>>(),
  },
  (t) => [index().on(t.userId, t.course, t.startedAt)],
);
