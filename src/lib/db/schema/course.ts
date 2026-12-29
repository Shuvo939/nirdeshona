import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { exams, levels, subjects } from "./exam";

/*
 * Courses: course → modules → lessons (text, video, PDF or a quiz that is an exam).
 * Students enrol, finish lessons, review the course and get a verifiable certificate.
 */

export const courseStatus = pgEnum("course_status", ["draft", "published", "archived"]);
export const courseLevel = pgEnum("course_level", ["beginner", "intermediate", "advanced"]);
/** Catalog shelves: Basic (Bangla, English, technology), Class 9–12, Admission, Jobs, Skills. */
export const courseCategory = pgEnum("course_category", ["basic", "school", "hsc", "admission", "jobs", "skills"]);
export const lessonKind = pgEnum("lesson_kind", ["text", "video", "pdf", "quiz"]);
/** Who can open a course: everyone, Pro learners only, or free lessons with Pro ones mixed in. */
export const courseAccess = pgEnum("course_access", ["free", "pro", "mixed"]);

export const courses = pgTable(
  "courses",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    locale: text().notNull().default("bn"),
    title: text().notNull(),
    subtitle: text(),
    description: text().notNull().default(""), // Markdown
    coverKey: text(),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    subjectId: uuid().references(() => subjects.id, { onDelete: "set null" }),
    difficulty: courseLevel().notNull().default("beginner"),
    category: courseCategory().notNull().default("basic"),
    status: courseStatus().notNull().default("draft"),
    instructorId: text().references(() => users.id, { onDelete: "set null" }),
    instructorName: text(), // shown when the instructor has no account here
    outcomes: jsonb().$type<string[]>().notNull().default([]), // "what you'll learn"
    requirements: jsonb().$type<string[]>().notNull().default([]),
    certificate: boolean().notNull().default(true),
    // Quiz lessons count as finished at this score (percent).
    passPercent: smallint().notNull().default(60),
    // Lessons open in order: each one unlocks when every earlier lesson is finished (lib/courses/gating.ts).
    sequential: boolean().notNull().default(false),
    featured: boolean().notNull().default(false),
    access: courseAccess().notNull().default("free"),
    /** Price of Pro access to this one course (taka); null = only through a Pro plan. */
    priceBdt: integer(),
    compareBdt: integer(),
    /** How long a bought course stays open: days from the purchase, or until a date (the exam); neither = for good. */
    accessDays: integer(),
    accessUntil: timestamp({ withTimezone: true }),
    /** A course whose lessons live in code ("ict" = HSC ICT, lib/ict); its rows are kept in step by the content seed. */
    builtin: text().unique(),
    /** Built-in courses: which of its tools are Pro ("labs", "challenges", "playground", "tests", "tutor"). */
    proFeatures: jsonb().$type<string[]>().notNull().default([]),
    /** Built-in courses with practice sets: how many of each item are free when its tests are Pro (lib/course-kit/access.ts). */
    freeSets: smallint().notNull().default(2),
    publishedAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.locale, t.publishedAt)],
);

export const courseModules = pgTable(
  "course_modules",
  {
    id: uuid().primaryKey().defaultRandom(),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text().notNull(),
    sort: smallint().notNull().default(0),
    /** Built-in courses: the chapter this module mirrors ("ch3"). */
    builtinKey: text(),
  },
  (t) => [index().on(t.courseId, t.sort), uniqueIndex().on(t.courseId, t.builtinKey)],
);

export const courseLessons = pgTable(
  "course_lessons",
  {
    id: uuid().primaryKey().defaultRandom(),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    moduleId: uuid()
      .notNull()
      .references(() => courseModules.id, { onDelete: "cascade" }),
    title: text().notNull(),
    kind: lessonKind().notNull().default("text"),
    body: text().notNull().default(""), // Markdown (all kinds can have notes)
    videoUrl: text(), // YouTube / Vimeo link or an R2 key for an uploaded video
    fileKey: text(), // PDF in R2
    examId: uuid().references(() => exams.id, { onDelete: "set null" }), // quiz lessons
    minutes: smallint().notNull().default(5),
    preview: boolean().notNull().default(false), // free preview without enrolling
    /** Downloadable files or links shown under the lesson. */
    resources: jsonb().$type<{ title: string; key?: string; url?: string }[]>().notNull().default([]),
    /** Completing the lesson needs a pass in every exercise embedded in its text. */
    requireExercises: boolean().notNull().default(false),
    /** In a mixed course: opens only for Pro learners (preview still wins). */
    pro: boolean().notNull().default(false),
    /** Built-in courses: the lesson in code this row mirrors ("ch3/conversion"). */
    builtinKey: text(),
    sort: smallint().notNull().default(0),
  },
  (t) => [index().on(t.moduleId, t.sort), index().on(t.courseId), uniqueIndex().on(t.courseId, t.builtinKey)],
);

export const enrollments = pgTable(
  "enrollments",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    enrolledAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastLessonId: uuid().references(() => courseLessons.id, { onDelete: "set null" }),
    lastSeenAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] }), index().on(t.courseId)],
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: uuid()
      .notNull()
      .references(() => courseLessons.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] }), index().on(t.userId, t.courseId)],
);

/** Private notes a student writes on a lesson (several per lesson, pinnable, colour-tagged). */
export const lessonNotes = pgTable(
  "lesson_notes",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Exactly one of the two: a note on a lesson, or on the course as a whole.
    lessonId: uuid().references(() => courseLessons.id, { onDelete: "cascade" }),
    courseId: uuid().references(() => courses.id, { onDelete: "cascade" }),
    body: text().notNull(),
    color: text(), // "yellow" | "green" | "blue" | "red" | null
    pinned: boolean().notNull().default(false),
    // Set when the owner deletes it: the note waits in their Trash for 30 days.
    deletedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.lessonId), index().on(t.userId, t.courseId), check("lesson_notes_one_target", sql`num_nonnulls(${t.lessonId}, ${t.courseId}) = 1`)],
);

/** News from the course team to its learners (new chapter, exam date, a correction). */
export const courseAnnouncements = pgTable(
  "course_announcements",
  {
    id: uuid().primaryKey().defaultRandom(),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text().notNull(),
    body: text().notNull().default(""), // Markdown
    pinned: boolean().notNull().default(false),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    // Set once when the learners' bells were rung, so an edit never rings them again.
    notifiedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.courseId, t.createdAt)],
);

export const courseReviews = pgTable(
  "course_reviews",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    rating: smallint().notNull(),
    body: text(),
    hidden: boolean().notNull().default(false),
    // One public answer from the course team.
    reply: text(),
    replyBy: text().references(() => users.id, { onDelete: "set null" }),
    repliedAt: timestamp({ withTimezone: true }),
    // Set when the reviewer deletes it: hidden everywhere, waits in their Trash for 30 days.
    deletedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] }), index().on(t.courseId)],
);

/** "Helpful" votes on a review (the review is identified by its author + course). */
export const courseReviewVotes = pgTable(
  "course_review_votes",
  {
    voterId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reviewerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.voterId, t.reviewerId, t.courseId] }), index().on(t.reviewerId, t.courseId)],
);

/** Issued when every lesson is complete; `serial` is the public verification code. */
export const certificates = pgTable(
  "certificates",
  {
    id: uuid().primaryKey().defaultRandom(),
    serial: text().notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    nameOnCertificate: text().notNull(),
    courseTitle: text().notNull(),
    minutes: integer().notNull().default(0), // total lesson minutes at issue time
    issuedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.serial), uniqueIndex().on(t.userId, t.courseId)],
);

/** Courses a learner saved for later (wishlist). */
export const courseWishlist = pgTable(
  "course_wishlist",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] })],
);

/**
 * AI summary of one person's notes in one course (Step 18, plan feature `ai.summary`). Kept so the
 * same notes are never summarised twice: `notesHash` is the hash of the text that was sent, and a
 * new summary is only made (and counted) when the notes changed.
 */
export const noteSummaries = pgTable(
  "note_summaries",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    lang: text().notNull().default("bn"),
    notesHash: text().notNull(),
    summary: text().notNull(), // Markdown
    cards: jsonb().$type<{ q: string; a: string }[]>().notNull().default([]),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.userId, t.courseId, t.lang)],
);

/** Pro access to one course given to one learner (by staff today; by payment later). */
export const courseGrants = pgTable(
  "course_grants",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    source: text().notNull().default("admin"), // admin | scholarship | payment
    endsAt: timestamp({ withTimezone: true }), // null = no end
    grantedBy: text().references(() => users.id, { onDelete: "set null" }),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] }), index().on(t.courseId)],
);
