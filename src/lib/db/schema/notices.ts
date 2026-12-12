import { boolean, date, index, integer, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Site notices and special days (Step 21).
 * A notice is a short official announcement (exam schedule, result, holiday, maintenance) with its own page
 * at /notices/<slug>; one published notice can also run as a strip at the top of every page until a date.
 * A special day (21 February, Victory Day, Eid…) puts its name and a quote at the top of the site on that
 * Dhaka calendar day: every year (year null) or one year only, for days whose date moves (Eid).
 */

export const notices = pgTable(
  "notices",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    kind: text().notNull().default("general"), // general | exam | result | holiday | urgent
    titleBn: text().notNull(),
    titleEn: text(),
    bodyBn: text().notNull().default(""), // Markdown
    bodyEn: text().notNull().default(""),
    linkUrl: text(), // a site path or https link, e.g. the official notice or a form
    fileKey: text(), // an attached PDF or picture in R2 (folder "notices")
    pinned: boolean().notNull().default(false),
    banner: boolean().notNull().default(false), // also shown as the strip at the top of the site
    bannerUntil: date({ mode: "string" }), // last Dhaka day of the strip; null = until turned off
    status: text().notNull().default("draft"), // draft | published | archived
    publishedAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.publishedAt)],
);

export const specialDays = pgTable(
  "special_days",
  {
    id: uuid().primaryKey().defaultRandom(),
    month: smallint().notNull(), // 1–12
    day: smallint().notNull(), // 1–31
    year: integer(), // null = every year
    titleBn: text().notNull(),
    titleEn: text().notNull().default(""),
    quoteBn: text().notNull().default(""),
    quoteEn: text().notNull().default(""),
    quoteBy: text().notNull().default(""),
    quoteByEn: text().notNull().default(""),
    linkUrl: text(),
    hidden: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.month, t.day)],
);
