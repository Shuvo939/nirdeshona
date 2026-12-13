import { boolean, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { questions } from "./exam";

/*
 * Study hub (Step 12): spaced-repetition revision. Questions a member got wrong (or saved) become
 * cards in boxes 1–6; a right answer moves a card up a box and pushes it further out, a wrong one
 * sends it back to box 1 (see lib/study/srs.ts). Every review is logged for the daily goal and streak.
 */

export const reviewCards = pgTable(
  "review_cards",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    box: smallint().notNull().default(1),
    dueAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    reps: integer().notNull().default(0),
    lapses: integer().notNull().default(0),
    lastCorrect: boolean(),
    source: text().notNull().default("wrong"), // wrong | saved
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] }), index().on(t.userId, t.dueAt)],
);

export const reviewLog = pgTable(
  "review_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    correct: boolean().notNull(),
    boxAfter: smallint().notNull(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.at)],
);

/*
 * Study planner (Step 12): one goal per member (a name and an optional exam date for the countdown),
 * a weekly routine of study sessions (weekday 0 = Sunday … 6 = Saturday, start in minutes after
 * midnight Dhaka time) and a tick for each session done on a given day.
 */

export const studyPlans = pgTable("study_plans", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text(),
  targetDate: date({ mode: "string" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const studySessions = pgTable(
  "study_sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weekday: smallint().notNull(),
    startMin: smallint().notNull(),
    minutes: smallint().notNull(),
    subject: text().notNull(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.weekday)],
);

export const studyChecks = pgTable(
  "study_checks",
  {
    sessionId: uuid()
      .notNull()
      .references(() => studySessions.id, { onDelete: "cascade" }),
    day: date({ mode: "string" }).notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.day] }), index().on(t.userId, t.day)],
);

/**
 * The performance coach's latest advice for one person (Step 18, plan feature `ai.coach`).
 * `statsHash` is the hash of the results it was written from; unchanged results reuse it.
 */
export const coachReports = pgTable("coach_reports", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  lang: text().notNull().default("bn"),
  statsHash: text().notNull(),
  plan: jsonb().$type<{ summary: string; steps: string[]; tips: { topic: string; tip: string }[] }>().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
