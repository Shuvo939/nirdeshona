import { sql } from "drizzle-orm";
import { date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import type { LessonPart } from "@/lib/ict/left";

import { users } from "./auth";

/*
 * HSC ICT (lib/ict). The lessons, labs and challenges live in code (src/lib/ict/content), so only
 * what a student does is stored here: lesson progress and knowledge-check scores, saved coding
 * projects, passed challenges, and a per-day activity count for the dashboard. Student code never
 * runs on the server — it runs in the student's own browser (Web Workers / sandboxed iframes).
 */

/** One row per student and lesson ("ch3/number-basics"). */
export const ictProgress = pgTable(
  "ict_progress",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    lesson: text().notNull(),
    chapter: text().notNull(),
    done: timestamp({ withTimezone: true }),
    // Best knowledge-check result, and the latest (for weak-topic hints).
    bestScore: integer().notNull().default(0),
    lastScore: integer().notNull().default(0),
    total: integer().notNull().default(0),
    tries: integer().notNull().default(0),
    /** The latest attempt's answers (one per question, as given), so a reload shows them marked. */
    answers: jsonb().$type<unknown[] | null>(),
    /** Every attempt's score, newest last (at most 30). */
    history: jsonb().$type<{ s: number; t: number; at: string }[]>().notNull().default([]),
    /** What was tried inside the lesson (lib/ict/left.ts PARTS); null on rows from before this was recorded. */
    parts: jsonb().$type<LessonPart[] | null>(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lesson] }), index().on(t.userId, t.updatedAt)],
);

/** A student's saved code: one or more files of one kind. */
export const ictProjects = pgTable(
  "ict_projects",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text().notNull(),
    kind: text().notNull(), // c | python | web | sql
    files: jsonb().$type<{ name: string; code: string }[]>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.updatedAt)],
);

/**
 * A project's read-only link (/ict/code/shared/<id>): it shows the project as it is now. Ending it closes the address for good;
 * sharing again makes a new one. `blockedAt`: closed by staff after a report, and the project cannot be shared again.
 */
export const ictShares = pgTable(
  "ict_shares",
  {
    id: uuid().primaryKey().defaultRandom(),
    projectId: uuid().notNull().references(() => ictProjects.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp({ withTimezone: true }),
    blockedAt: timestamp({ withTimezone: true }),
  },
  (t) => [uniqueIndex("ict_shares_open").on(t.projectId).where(sql`${t.endedAt} is null`), index().on(t.projectId)],
);

/** Challenges a student has passed (all example tests matched in their browser). */
export const ictChallengePasses = pgTable(
  "ict_challenge_passes",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    challenge: text().notNull(),
    code: text().notNull(),
    passedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.challenge] })],
);

/** How much a student did on a day, by kind (lesson | check | lab | run | challenge | tutor). */
export const ictActivity = pgTable(
  "ict_activity",
  {
    userId: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    day: date().notNull(),
    kind: text().notNull(),
    count: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day, t.kind] })],
);

/** What a learner set for the course (lib/ict/prefs) and the lessons they bookmarked: one row each. */
export const ictPrefs = pgTable("ict_prefs", {
  userId: text().primaryKey().references(() => users.id, { onDelete: "cascade" }),
  settings: jsonb().$type<Record<string, unknown>>().notNull().default({}),
  marks: jsonb().$type<Record<string, { tag: string; at: string }>>().notNull().default({}),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
