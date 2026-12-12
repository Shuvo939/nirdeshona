import { date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * "Work with us" (Step 21). Admins list openings (volunteer writers, question setters, teachers, developers…);
 * anyone can apply to one or send a general application. Applications hold personal data: only admins read
 * them, no files are stored (a CV or portfolio is a link the applicant controls), and nothing goes to AI.
 */

export const openings = pgTable(
  "openings",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    titleBn: text().notNull(),
    titleEn: text().notNull().default(""),
    area: text().notNull().default("content"), // content | teaching | questions | tech | design | community | other
    kind: text().notNull().default("volunteer"), // volunteer | part_time | full_time | internship | contract
    location: text().notNull().default(""), // empty = remote
    summaryBn: text().notNull().default(""), // Markdown: what you'll do, who we look for
    summaryEn: text().notNull().default(""),
    applyUntil: date({ mode: "string" }), // last Dhaka day; null = open until closed
    status: text().notNull().default("draft"), // draft | open | closed
    sort: integer().notNull().default(0),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.sort)],
);

export const jobApplications = pgTable(
  "job_applications",
  {
    id: uuid().primaryKey().defaultRandom(),
    openingId: uuid().references(() => openings.id, { onDelete: "set null" }), // null = general application
    area: text().notNull().default("other"),
    name: text().notNull(),
    email: text().notNull(),
    phone: text().notNull().default(""),
    city: text().notNull().default(""),
    message: text().notNull(), // about the applicant and why
    link: text(), // CV / portfolio / sample work (https)
    status: text().notNull().default("new"), // new | shortlisted | rejected | hired
    notes: text().notNull().default(""), // admins only
    userId: text().references(() => users.id, { onDelete: "set null" }),
    ipHash: text(), // salted hash, only for rate limiting
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.openingId), index().on(t.email, t.createdAt), index().on(t.ipHash, t.createdAt)],
);
