import { boolean, foreignKey, index, pgTable, primaryKey, text, timestamp, uuid, vector } from "drizzle-orm/pg-core";

import { questions } from "./exam";
import { contentIndex } from "./registry";

/*
 * What a text means, as numbers (lib/meaning). It hangs on the row of `content_index`: whatever leaves that list
 * (unpublished, hidden, deleted) leaves here in the same moment. Needs Postgres with pgvector; where that is
 * missing (a computer at home) the migration leaves these two tables out and search goes by words.
 */
export const embeddings = pgTable(
  "embeddings",
  {
    kind: text().notNull(),
    ref: text().notNull(),
    locale: text().notNull(),
    model: text().notNull(),
    /** The hash of the index row when it was last looked at, and of the words that were turned into numbers. */
    seen: text().notNull(),
    contentHash: text().notNull(),
    /** A few words only (rules.ts). */
    short: boolean().notNull().default(false),
    v: vector({ dimensions: 1024 }).notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.kind, t.ref, t.locale, t.model] }),
    foreignKey({ name: "embeddings_content_fk", columns: [t.kind, t.ref, t.locale], foreignColumns: [contentIndex.kind, contentIndex.ref, contentIndex.locale] }).onDelete("cascade"),
  ],
);

/** The same for the questions of the bank, which are never in `content_index`. Who may see a question is asked each time. */
export const questionVectors = pgTable(
  "question_vectors",
  {
    questionId: uuid()
      .primaryKey()
      .references(() => questions.id, { onDelete: "cascade" }),
    model: text().notNull(),
    contentHash: text().notNull(),
    v: vector({ dimensions: 1024 }).notNull(),
    /** The question's own `updated_at` at that moment. */
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.updatedAt)],
);
