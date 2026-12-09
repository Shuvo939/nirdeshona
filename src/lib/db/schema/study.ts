import { boolean, index, integer, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
