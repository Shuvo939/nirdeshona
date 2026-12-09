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

/*
 * Tuition posts (Hire a Teacher): a parent or student describes the tuition they need; verified
 * tutors apply. The poster's phone is shown only to the poster and to tutors they shortlist; the
 * phone a tutor gives when applying is shown only to that tutor and the poster.
 */
export const tuitionPosts = pgTable(
  "tuition_posts",
  {
    id: uuid().primaryKey().defaultRandom(),
    authorId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text().notNull().default("open"), // open | filled | closed | hidden
    levelSlug: text().notNull(),
    subjects: text().array().notNull().default(sql`'{}'::text[]`),
    medium: text().notNull(), // bangla | english_version | english_medium | madrasa
    mode: text().notNull(), // home | online
    district: text().notNull(),
    area: text().notNull().default(""), // neighbourhood only — never a house address
    students: smallint().notNull().default(1),
    studentGender: text(), // male | female
    tutorGender: text().notNull().default("any"), // any | male | female
    salary: integer().notNull(), // taka per month
    daysPerWeek: smallint().notNull(),
    time: text().notNull().default(""),
    requirements: text().notNull().default(""),
    phone: text().notNull(), // private
    applications: integer().notNull().default(0),
    views: integer().notNull().default(0),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    filledAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.district, t.levelSlug), index().on(t.authorId, t.createdAt)],
);

export const tuitionApplications = pgTable(
  "tuition_applications",
  {
    id: uuid().primaryKey().defaultRandom(),
    postId: uuid()
      .notNull()
      .references(() => tuitionPosts.id, { onDelete: "cascade" }),
    tutorId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: text().notNull().default(""),
    phone: text().notNull(), // private: the poster and this tutor only
    status: text().notNull().default("sent"), // sent | shortlisted | declined | hired | withdrawn
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.postId, t.tutorId), index().on(t.tutorId, t.createdAt)],
);
