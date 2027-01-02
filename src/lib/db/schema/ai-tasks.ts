import { date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import type { RubricCheck } from "./exam";

import { users } from "./auth";

/** The owner's choice of model per AI job (lib/ai/tasks). No row, or null: the choice in the code. */
export const aiTasks = pgTable("ai_tasks", {
  task: text().primaryKey(),
  provider: text(),
  model: text(),
  // What it was before the last change, for "go back".
  prevProvider: text(),
  prevModel: text(),
  by: text().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * How many times someone used a free AI job on one day in Dhaka (lib/ai/free-use). `who` is an account,
 * or for a guest a keyed hash of address and browser. Kept 3 days.
 */
export const aiFreeUse = pgTable(
  "ai_free_use",
  {
    day: date({ mode: "string" }).notNull(),
    who: text().notNull(),
    job: text().notNull(), // help | translation | checks | voice
    n: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.who, t.job] }), index().on(t.day)],
);

/**
 * The checks a practice question is judged by in the written-answer tool (lib/writing/checks-store), by a hash of the
 * question, its marks and level. Nobody's name or text. Gone when unused for 180 days.
 */
export const writingChecks = pgTable(
  "writing_checks",
  {
    key: text().primaryKey(),
    checks: jsonb().$type<(RubricCheck & { part: number })[]>().notNull(),
    sample: text().notNull().default(""),
    model: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    usedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.usedAt)],
);

/** Work given to Gemini's Batch API, at half the price, collected when it is ready (lib/ai/batch). */
export const aiBatches = pgTable(
  "ai_batches",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Whose work it is: "disha-check", "disha-fill" … */
    kind: text().notNull(),
    /** The provider's name for it ("batches/…"). */
    name: text().notNull(),
    model: text().notNull(),
    /** What each request was about, in the order they were sent. */
    items: jsonb().$type<string[]>().notNull(),
    status: text().$type<"sent" | "done" | "failed">().notNull().default("sent"),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    doneAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.status, t.kind)],
);
