import { boolean, date, index, integer, jsonb, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { courses } from "./course";
import { chapters, questions, subjects } from "./exam";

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
  /** Push reminder this many minutes before a session; null: off (lib/study/remind.ts). */
  remindMin: smallint(),
  /** What they last built a routine from (lib/study/plan-items.ts `RoutineSetup`). */
  setup: jsonb().$type<Record<string, unknown>>(),
  /** Missed sessions up to this day were looked at: moved, or left alone. */
  missedUntil: date({ mode: "string" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** What a session or a task is for, and what it opens: practice on a chapter, a course, revision, an exam. */
const work = () => ({
  activity: text().notNull().default("read"), // read | practice | review | lesson | exam
  subjectId: uuid().references(() => subjects.id, { onDelete: "set null" }),
  chapterId: uuid().references(() => chapters.id, { onDelete: "set null" }),
  courseId: uuid().references(() => courses.id, { onDelete: "set null" }),
});

/** The weekly routine: repeats every week. A replaced routine is kept: its rows share one `archivedAt`. */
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
    ...work(),
    archivedAt: timestamp({ withTimezone: true }),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.weekday)],
);

/**
 * One thing to do once: a task of the coach's 7-day plan, a missed session moved to another day, or
 * something added by hand. `day` null: in the coach's plan, not in the routine yet.
 */
export const studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: date({ mode: "string" }),
    startMin: smallint(),
    minutes: smallint().notNull(),
    title: text().notNull(),
    note: text(),
    ...work(),
    source: text().notNull().default("self"), // self | coach | moved
    /** The coach's plan it belongs to, and its place there (1–7: which day). */
    batch: uuid(),
    pos: smallint().notNull().default(0),
    /** "sessionId|day" of the missed session it stands in for. */
    movedFrom: text(),
    doneAt: timestamp({ withTimezone: true }),
    auto: boolean().notNull().default(false),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.day), index().on(t.userId, t.batch)],
);

/** Time really studied, from the focus timer: one row per stretch. */
export const studyFocus = pgTable(
  "study_focus",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: date({ mode: "string" }).notNull(),
    seconds: integer().notNull(),
    label: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.day)],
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
    /** Ticked by the work itself (a practice taken, a lesson finished). */
    auto: boolean().notNull().default(false),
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
  plan: jsonb().$type<{ summary: string; steps: (string | { day: number; activity: string; topic: string; minutes: number; text: string })[]; tips: { topic: string; tip: string }[] }>().notNull(),
  /** Its tasks in study_tasks. */
  batch: uuid(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * A result of a study tool, kept for its owner's history (lib/study/runs.ts): a checked answer, a
 * quiz made from notes, a summary of a PDF. `input` is what they typed, `result` what came back.
 * `score` is null until there is one (a quiz not finished yet). `parentId`: the attempt before it.
 */
export const toolRuns = pgTable(
  "tool_runs",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tool: text().notNull(), // writing | quiz | pdf (lib/study/run-rules.ts)
    title: text().notNull(),
    input: jsonb().$type<Record<string, unknown>>().notNull(),
    result: jsonb().$type<Record<string, unknown>>().notNull(),
    score: real(),
    max: real(),
    parentId: uuid(),
    /** The address of its public page while its owner shares it. */
    shareKey: text().unique(),
    /** "Was this useful?": null = not answered. */
    helpful: boolean(),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.tool, t.createdAt), index().on(t.trashedAt)],
);

/**
 * A member's own revision cards (lib/study/own-cards.ts): a question from a quiz they made, a
 * definition from their PDF, anything they put there themselves. Same boxes and dates as review_cards
 * (lib/study/srs.ts), but the text is theirs, so nobody else ever sees one.
 */
export const ownCards = pgTable(
  "own_cards",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    front: text().notNull(),
    back: text().notNull(),
    /** Where it came from: quiz | pdf | disha | self. */
    source: text().notNull().default("self"),
    /** sha-256 of the front: the same card is never added twice. */
    frontHash: text().notNull(),
    box: smallint().notNull().default(1),
    dueAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    reps: integer().notNull().default(0),
    lapses: integer().notNull().default(0),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.userId, t.frontHash), index().on(t.userId, t.dueAt), index().on(t.trashedAt)],
);

/**
 * A document of the tools (a CV, a biodata, a cover letter) that its owner chose to keep in the account,
 * one by one (lib/tools/cloud.ts). Words only: photos stay on the device. A removed one loses its words at
 * once; the empty row (`data` null) tells the person's other devices to drop their copy.
 */
export const toolDocs = pgTable(
  "tool_docs",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tool: text().notNull(), // cv
    docId: text().notNull(), // made on the device
    data: jsonb().$type<Record<string, unknown>>(),
    /** When it was last changed on a device: the later one wins. */
    editedAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tool, t.docId] })],
);
