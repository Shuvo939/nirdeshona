import type { Papers } from "@/lib/tools/pack/model";
import { date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { examPatterns, levels } from "./exam";

/*
 * Circular tracker (Step 21): job and admission circulars entered by editors from the official notice.
 * Dates are Dhaka calendar days ("YYYY-MM-DD"). A circular can point at a syllabus level and an exam pattern,
 * so its page lists the matching model tests. Readers save ("follow") circulars and get a bell reminder
 * before the deadline and the exam. Nothing is scraped: every circular links to its official source.
 */

export const circulars = pgTable(
  "circulars",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    kind: text().notNull().default("job"), // job | admission
    titleBn: text().notNull(),
    titleEn: text(),
    organization: text().notNull(),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    patternId: uuid().references(() => examPatterns.id, { onDelete: "set null" }),
    summary: text().notNull().default(""), // Markdown, the circular's language (usually Bangla)
    posts: integer(), // vacancies / seats
    eligibility: text().notNull().default(""),
    fee: text().notNull().default(""),
    applyFrom: date({ mode: "string" }),
    applyUntil: date({ mode: "string" }),
    examDate: date({ mode: "string" }),
    examNote: text().notNull().default(""),
    applyUrl: text(),
    sourceUrl: text(), // the official notice
    papers: jsonb().$type<Papers>(), // sizes of the photo, signature and certificates, as the notice says (lib/tools/pack/model)
    fileKey: text(), // a copy of the circular in R2 (folder "circulars")
    status: text().notNull().default("draft"), // draft | published | archived
    publishedAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.applyUntil), index().on(t.examDate)],
);

export const circularFollows = pgTable(
  "circular_follows",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    circularId: uuid()
      .notNull()
      .references(() => circulars.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    deadlineRemindedAt: timestamp({ withTimezone: true }),
    examRemindedAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.circularId] }), index().on(t.circularId)],
);
