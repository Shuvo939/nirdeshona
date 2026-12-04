import { boolean, index, jsonb, pgEnum, pgTable, real, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

import type { DataOf, Kind, Settings } from "@/lib/exercises/model";

import { users } from "./auth";

/*
 * Interactive exercises (H5P-style blocks) embedded in articles and lessons with
 * `::exercise[slug]`. Authors write `source` text; `data` is the parsed form.
 * An exercise that readers have attempted is archived, never deleted.
 */

export const exerciseStatus = pgEnum("exercise_status", ["draft", "published", "archived"]);

export const exercises = pgTable(
  "exercises",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    locale: text().notNull().default("bn"),
    kind: text().$type<Kind>().notNull(),
    source: text().notNull(),
    data: jsonb().$type<DataOf[Kind]>().notNull(),
    settings: jsonb().$type<Settings>().notNull(),
    explanation: text(),
    tags: text().array().notNull().default([]),
    status: exerciseStatus().notNull().default("draft"),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    updatedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.updatedAt), index().on(t.kind)],
);

/** One finished try by a signed-in reader (guests keep theirs in the browser). */
export const exerciseAttempts = pgTable(
  "exercise_attempts",
  {
    id: uuid().primaryKey().defaultRandom(),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    score: real().notNull(),
    max: real().notNull(),
    percent: smallint().notNull(),
    passed: boolean().notNull(),
    /** assessed = checked by the server; practice = reported by the browser */
    checkedBy: text().$type<"server" | "browser">().notNull(),
    /** per question / item: right or wrong (for "hardest questions") */
    marks: jsonb().$type<Record<string, boolean>>().notNull().default({}),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.exerciseId, t.createdAt), index().on(t.userId, t.exerciseId)],
);
