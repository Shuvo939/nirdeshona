import { sql } from "drizzle-orm";
import { index, integer, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Ni Tutor (Step 15): a member registers as a tutor, staff verify them with a document, and only
 * verified tutors are listed. Name and photo come from the account; contact details are never public.
 * Rating totals live on the profile so the directory sorts without joins.
 */

export const tutorProfiles = pgTable(
  "tutor_profiles",
  {
    userId: text()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text().notNull().unique(), // teacher code, e.g. NT48213 — shared with students
    status: text().notNull().default("pending"), // pending | verified | rejected | suspended
    headline: text().notNull(),
    about: text().notNull().default(""),
    subjects: text().array().notNull().default(sql`'{}'::text[]`),
    levels: text().array().notNull().default(sql`'{}'::text[]`), // level slugs
    mediums: text().array().notNull().default(sql`'{}'::text[]`), // bangla | english_version | english_medium | madrasa
    modes: text().array().notNull().default(sql`'{}'::text[]`), // home | online | batch
    district: text().notNull(), // district slug (lib/tutors/places)
    areas: text().notNull().default(""), // free text: neighbourhoods they cover
    gender: text(), // male | female (optional, for families who ask)
    education: text().notNull().default(""), // institution and degree
    experienceYears: smallint().notNull().default(0),
    feeMin: integer(), // taka per month
    feeMax: integer(),
    availability: text().notNull().default(""),
    docKey: text(), // private R2 key of the verification document (ID / student card)
    rejectReason: text(),
    verifiedAt: timestamp({ withTimezone: true }),
    verifiedBy: text().references(() => users.id, { onDelete: "set null" }),
    ratingSum: integer().notNull().default(0),
    ratingCount: integer().notNull().default(0),
    views: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.district), index().using("gin", t.subjects), index().using("gin", t.levels)],
);

export const tutorReviews = pgTable(
  "tutor_reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    tutorId: text()
      .notNull()
      .references(() => tutorProfiles.userId, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: smallint().notNull(), // 1–5
    body: text().notNull().default(""),
    status: text().notNull().default("visible"), // visible | hidden
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.tutorId, t.userId), index().on(t.tutorId, t.status, t.createdAt)],
);
