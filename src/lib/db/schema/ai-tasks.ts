import { date, index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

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
    job: text().notNull(), // help | translation
    n: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.who, t.job] }), index().on(t.day)],
);
