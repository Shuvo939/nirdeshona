import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { users } from "./auth";
import { institutions } from "./institution";

/*
 * Examination engine.
 *
 * levels → subjects → chapters  (curriculum tree: class-6…10, ssc, hsc, admission, job)
 * questions (+ options, answer keys, versioned rubrics)
 * exams (live | practice) → exam_questions
 * exam_attempts → attempt_answers
 * grading_jobs → grading_results (+ teacher grading_reviews)
 *
 * Question type and evaluation method are separate: a narration question can be
 * graded by rules, by AI, or both (hybrid = rules first, AI when rules can't decide).
 */

/**
 * Layout of a question's answer area (lib/exam/blanks.ts). Gaps are `[[1]]`, `[[2]]` … in the stem, table cells or
 * flow-chart boxes; one accepted list per gap in answer_keys.accepted ("right||also right").
 * - cloze: gaps typed in the text; `bank` shown as a word table ("box") or as chips dragged into the gaps ("drag").
 * - table / flow: gaps inside an information table or a flow chart below the stem.
 * - order: a matching question shown as sentences to put in order (match key = position).
 */
export type QuestionDisplay =
  | { kind: "cloze"; mode?: "type" | "box" | "drag"; bank?: string[] }
  | { kind: "table"; head?: string[]; rows: string[][] }
  | { kind: "flow"; steps: string[] }
  | { kind: "order" };

export const questionType = pgEnum("question_type", [
  "mcq_single",
  "mcq_multi",
  "true_false",
  "fill_blank",
  "short_answer",
  "numeric",
  "grammar", // narration, voice, transformation, correction
  "written", // short question, paragraph, essay
  "comprehension",
  "creative", // বাংলা সৃজনশীল stimulus; parts ক/খ/গ/ঘ are child questions
  "matching",
]);
export const evaluationMethod = pgEnum("evaluation_method", ["rule", "ai", "hybrid", "manual"]);
export const difficulty = pgEnum("difficulty", ["easy", "medium", "hard"]);
// ai_checked: passed the AI factory's checks, waiting for a person; rejected: turned down in review (kept, never shown).
export const contentStatus = pgEnum("question_status", ["draft", "review", "active", "retired", "ai_checked", "rejected"]);
export const questionSourceKind = pgEnum("question_source_kind", ["past_paper", "book", "ai", "teacher"]);
export const examMode = pgEnum("exam_mode", ["live", "practice"]);
export const examStatus = pgEnum("exam_status", ["draft", "scheduled", "open", "closed", "archived"]);
export const attemptStatus = pgEnum("attempt_status", ["in_progress", "submitted", "grading", "graded", "expired"]);
export const answerStatus = pgEnum("answer_status", ["pending", "graded", "needs_review", "unanswered", "waiting"]);
export const gradedBy = pgEnum("graded_by", ["rule", "ai", "teacher"]);
export const jobStatus = pgEnum("job_status", ["queued", "processing", "done", "failed"]);

/* ---------------------------------------------------------------- curriculum */

/** Syllabus node kinds under a subject: a paper (1st/2nd paper) holds chapters, a chapter holds topics. Any depth. */
export const syllabusKind = pgEnum("syllabus_kind", ["paper", "chapter", "topic"]);

/**
 * Levels form a shallow tree: an exam family can have children (Job → BCS, Bank, Primary).
 * Flat pickers elsewhere (tutors, onboarding, menus) list top-level, visible levels only.
 */
export const levels = pgTable(
  "levels",
  {
    id: uuid().primaryKey().defaultRandom(),
    parentId: uuid().references((): AnyPgColumn => levels.id, { onDelete: "set null" }),
    slug: text().notNull().unique(),
    nameBn: text().notNull(),
    nameEn: text().notNull(),
    sort: smallint().notNull().default(0),
    hidden: boolean().notNull().default(false),
  },
  (t) => [index().on(t.parentId)],
);

export const subjects = pgTable(
  "subjects",
  {
    id: uuid().primaryKey().defaultRandom(),
    levelId: uuid()
      .notNull()
      .references(() => levels.id, { onDelete: "cascade" }),
    slug: text().notNull(),
    nameBn: text().notNull(),
    nameEn: text().notNull(),
    sort: smallint().notNull().default(0),
    hidden: boolean().notNull().default(false),
  },
  (t) => [uniqueIndex().on(t.levelId, t.slug)],
);

/**
 * The syllabus below a subject: papers, chapters and topics as one tree (lib/syllabus).
 * `path` is the materialised chain of ids ("/<root>/<child>/") for "this node and everything below"
 * filters (`path like '/…/%'`). A node with questions anywhere below it is hidden, never deleted.
 */
export const chapters = pgTable(
  "chapters",
  {
    id: uuid().primaryKey().defaultRandom(),
    subjectId: uuid()
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    parentId: uuid().references((): AnyPgColumn => chapters.id, { onDelete: "cascade" }),
    kind: syllabusKind().notNull().default("chapter"),
    path: text().notNull().default(""),
    nameBn: text().notNull(),
    nameEn: text(),
    sort: smallint().notNull().default(0),
    hidden: boolean().notNull().default(false),
  },
  (t) => [index().on(t.subjectId), index().on(t.parentId), index("chapters_path_idx").using("btree", t.path.op("text_pattern_ops"))],
);

/* ---------------------------------------------------------------- question bank */

export const questions = pgTable(
  "questions",
  {
    id: uuid().primaryKey().defaultRandom(),
    // Creative (সৃজনশীল) and comprehension: the stimulus is the parent, parts are children.
    parentId: uuid().references((): AnyPgColumn => questions.id, { onDelete: "cascade" }),
    partLabel: text(), // "ক", "খ", "a", "b" ...
    sort: smallint().notNull().default(0),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    subjectId: uuid().references(() => subjects.id, { onDelete: "set null" }),
    chapterId: uuid().references(() => chapters.id, { onDelete: "set null" }),
    topic: text(),
    type: questionType().notNull(),
    evaluation: evaluationMethod().notNull().default("rule"),
    language: text().notNull().default("bn"),
    stem: text().notNull(), // Markdown; may reference R2 images; [[1]], [[2]] … mark answer gaps (lib/exam/blanks)
    // How the answer area looks (word box, drag & drop, table, flow chart, put-in-order); null = the type's default.
    display: jsonb().$type<QuestionDisplay>(),
    marks: numeric({ precision: 6, scale: 2, mode: "number" }).notNull().default(1),
    negativeMarks: numeric({ precision: 6, scale: 2, mode: "number" }).notNull().default(0),
    difficulty: difficulty().notNull().default("medium"),
    board: text(), // "dhaka", "rajshahi", "du-ka", "bcs" ...
    examYear: smallint(),
    explanation: text(), // shown after the result
    status: contentStatus().notNull().default("draft"),
    // sha-256 of the normalised stem + options (lib/exam/dedupe.ts): exact duplicates share it.
    textHash: text(),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.subjectId, t.chapterId, t.status),
    index().on(t.parentId),
    index().on(t.type),
    index().on(t.textHash),
    // Near-duplicate search (pg_trgm similarity on the question text).
    index("questions_stem_trgm_idx").using("gin", sql`${t.stem} gin_trgm_ops`),
  ],
);

/**
 * Where a question comes from: a past paper (board / authority, exam, year, paper, page, scan in R2), a book,
 * the AI factory or a teacher. A question is shown as a past-paper question only when a person has verified it
 * against the source (verifiedBy / verifiedAt).
 */
export const questionSources = pgTable(
  "question_sources",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    kind: questionSourceKind().notNull(),
    authority: text(), // "dhaka", "bpsc", "du" … or a book's publisher
    exam: text(), // "SSC", "BCS preliminary", "DU Ka unit", a book title …
    year: smallint(),
    paperRef: text(), // "1st paper", "set B", "question 12"
    fileKey: text(), // R2 key of the scan / PDF
    page: smallint(),
    note: text(),
    // The past-paper import (P5) that made this question, if any.
    importId: uuid().references((): AnyPgColumn => paperImports.id, { onDelete: "set null" }),
    verifiedBy: text().references(() => users.id, { onDelete: "set null" }),
    verifiedAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.questionId), index().on(t.kind, t.authority, t.year), index().on(t.importId)],
);

export type QuestionSnapshot = {
  question: Record<string, unknown>;
  options: { text: string; isCorrect: boolean; matchKey: string | null }[];
  key: Record<string, unknown> | null;
  rubricVersion: number | null;
  parts: { partLabel: string | null; type: string; stem: string; marks: number; key: Record<string, unknown> | null; options?: { text: string; isCorrect: boolean; matchKey: string | null }[]; display?: QuestionDisplay }[];
};

/** Every edit keeps the version before it: who changed it, when and why. */
export const questionRevisions = pgTable(
  "question_revisions",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    version: integer().notNull(),
    snapshot: jsonb().$type<QuestionSnapshot>().notNull(),
    changedBy: text().references(() => users.id, { onDelete: "set null" }),
    reason: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.questionId, t.version)],
);

/* ---------------------------------------------------------------- exam patterns (lib/exam/patterns) */

export type PatternSection = {
  title: string;
  subjectId: string | null;
  chapterId: string | null;
  count: number;
  marks: number;
  /** Difficulty mix in percent; null = any. */
  mix: { easy: number; medium: number; hard: number } | null;
};

/**
 * A reusable exam blueprint (P6): sections (syllabus node, how many questions, marks each, difficulty mix), time and
 * negative marking. "Generate" turns it into a draft exam — a fixed paper, or a larger pool from which every attempt
 * draws its own paper section by section.
 */
export const examPatterns = pgTable("exam_patterns", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  description: text(),
  template: text(), // the built-in template it started from ("bcs-preliminary" …)
  levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
  sections: jsonb().$type<PatternSection[]>().notNull().default([]),
  durationMinutes: integer().notNull().default(30),
  negativePerWrong: numeric({ precision: 6, scale: 2, mode: "number" }),
  preset: text().$type<"normal" | "bcs">().notNull().default("normal"),
  passPercent: smallint(),
  locale: text().notNull().default("bn"),
  hidden: boolean().notNull().default(false),
  createdBy: text().references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/* ---------------------------------------------------------------- AI question factory (lib/qgen) */

export const qgenJobStatus = pgEnum("qgen_job_status", ["queued", "running", "done", "stopped", "failed"]);
export type QgenMix = { easy: number; medium: number; hard: number };

/**
 * One request to the AI question factory: a syllabus node, how many questions, which types, the difficulty mix
 * and the language. The work runs in small batches on the qgen queue; counters and token use add up as it goes.
 * Nothing it makes is published: questions land as ai_checked or review, and a person publishes them.
 */
export const qgenJobs = pgTable(
  "qgen_jobs",
  {
    id: uuid().primaryKey().defaultRandom(),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    subjectId: uuid()
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    chapterId: uuid().references(() => chapters.id, { onDelete: "set null" }),
    types: text().array().notNull(),
    count: smallint().notNull(),
    mix: jsonb().$type<QgenMix>().notNull(),
    language: text().notNull().default("bn"),
    instructions: text(),
    status: qgenJobStatus().notNull().default("queued"),
    promptVersion: text().notNull(),
    // Progress: asked = drafts requested from the model so far; made = saved to the bank.
    asked: smallint().notNull().default(0),
    made: smallint().notNull().default(0),
    aiChecked: smallint().notNull().default(0),
    toReview: smallint().notNull().default(0),
    dropped: smallint().notNull().default(0), // failed the rule checks
    duplicates: smallint().notNull().default(0),
    calls: integer().notNull().default(0),
    inputTokens: integer().notNull().default(0),
    outputTokens: integer().notNull().default(0),
    costUsd: numeric({ precision: 10, scale: 5, mode: "number" }).notNull().default(0),
    // Why drafts were dropped: { reason: count }.
    dropReasons: jsonb().$type<Record<string, number>>().notNull().default({}),
    error: text(),
    requestedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp({ withTimezone: true }),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.createdAt), index().on(t.status)],
);

/**
 * A past paper uploaded for import (P5): the file in R2 and what it is (authority, exam, year, paper). The AI reads it
 * and saves its MCQs as review questions with a past-paper source pointing at the page; a person checks each one
 * against the page before it counts as a verified past-paper question.
 */
export const paperImports = pgTable(
  "paper_imports",
  {
    id: uuid().primaryKey().defaultRandom(),
    fileKey: text().notNull(),
    mime: text().notNull(),
    fileName: text(),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    subjectId: uuid()
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    chapterId: uuid().references(() => chapters.id, { onDelete: "set null" }),
    authority: text(), // "dhaka", "bpsc", "du" …
    exam: text().notNull(), // "SSC", "44th BCS preliminary" …
    year: smallint(),
    paperRef: text(), // "1st paper", "set B"
    language: text().notNull().default("bn"),
    status: qgenJobStatus().notNull().default("queued"),
    promptVersion: text().notNull(),
    found: smallint().notNull().default(0), // MCQs the reader returned
    made: smallint().notNull().default(0), // saved to the bank
    keyOnPaper: smallint().notNull().default(0), // answers printed on the paper
    dropped: smallint().notNull().default(0),
    duplicates: smallint().notNull().default(0),
    skipped: smallint().notNull().default(0), // non-MCQ questions not imported
    verified: smallint().notNull().default(0), // checked against the page by a person
    calls: integer().notNull().default(0),
    inputTokens: integer().notNull().default(0),
    outputTokens: integer().notNull().default(0),
    costUsd: numeric({ precision: 10, scale: 5, mode: "number" }).notNull().default(0),
    error: text(),
    requestedBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.createdAt)],
);

/** How an AI-made question was made and checked: generator, verifier verdict and notes, rule checks, cost. */
export const questionAiMeta = pgTable(
  "question_ai_meta",
  {
    questionId: uuid()
      .primaryKey()
      .references(() => questions.id, { onDelete: "cascade" }),
    jobId: uuid().references(() => qgenJobs.id, { onDelete: "set null" }),
    provider: text().notNull(),
    model: text().notNull(),
    promptVersion: text().notNull(),
    // agree | disagree | unsure | skipped (easy questions are sampled) | none (no verifier answered)
    verdict: text().notNull(),
    verifierProvider: text(),
    verifierModel: text(),
    confidence: numeric({ precision: 3, scale: 2, mode: "number" }),
    notes: text(),
    checks: jsonb().$type<string[]>().notNull().default([]),
    costUsd: numeric({ precision: 10, scale: 6, mode: "number" }).notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.jobId)],
);

export const questionOptions = pgTable(
  "question_options",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    label: text(), // "ক", "A" (display only; order can be shuffled)
    text: text().notNull(),
    isCorrect: boolean().notNull().default(false),
    // For matching questions: the right-hand item this option pairs with.
    matchKey: text(),
    // Why this option is right or wrong; shown with the result (never during an attempt).
    explanation: text(),
    sort: smallint().notNull().default(0),
  },
  (t) => [index().on(t.questionId)],
);

/**
 * Deterministic answer key for rule-based grading.
 * accepted: every accepted written form (normalised before comparing).
 * patterns: optional regular expressions for grammar answers with many valid forms.
 */
export const answerKeys = pgTable("answer_keys", {
  questionId: uuid()
    .primaryKey()
    .references(() => questions.id, { onDelete: "cascade" }),
  accepted: jsonb().$type<string[]>().notNull().default([]),
  patterns: jsonb().$type<string[]>().notNull().default([]),
  numericValue: numeric({ precision: 20, scale: 6, mode: "number" }),
  tolerance: numeric({ precision: 20, scale: 6, mode: "number" }).notNull().default(0),
  caseSensitive: boolean().notNull().default(false),
  ignorePunctuation: boolean().notNull().default(true),
  partialCredit: boolean().notNull().default(true), // mcq_multi / multi-blank
  // Gap questions, one entry per gap (gap 1 = [0]): a short explanation shown beside that gap with the
  // result, and the gap's share of the marks (weights; empty = equal shares).
  gapNotes: jsonb().$type<string[]>().notNull().default([]),
  gapMarks: jsonb().$type<number[]>().notNull().default([]),
});

/** One yes/no condition worth a part of a criterion's marks (`grade-v2`, lib/grading/checks.ts). */
export type RubricCheck = {
  id: string;
  text: string;
  marks: number;
  /** When half the marks are given. Without it the check is met or not. */
  partialWhen?: string | null;
  accept?: string[];
  reject?: string[];
  /** Earns nothing unless this earlier check did. */
  dependsOn?: string | null;
};
export type RubricCriterion = { name: string; maxScore: number; description?: string; checks?: RubricCheck[] };

/** Versioned rubric for AI grading. The newest version is used for new gradings. */
export const rubrics = pgTable(
  "rubrics",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    version: integer().notNull().default(1),
    modelAnswer: text().notNull(),
    keyPoints: jsonb().$type<string[]>().notNull().default([]),
    criteria: jsonb().$type<RubricCriterion[]>().notNull().default([]),
    acceptedAlternatives: text(),
    deductions: text(), // what loses marks
    // The checks inside `criteria`: draft until a teacher approves them; only approved ones mark (grade-v2).
    checksStatus: text().$type<"draft" | "approved">().notNull().default("draft"),
    checksApprovedBy: text().references(() => users.id, { onDelete: "set null" }),
    checksApprovedAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.questionId, t.version)],
);

/* ---------------------------------------------------------------- exams */

export const exams = pgTable(
  "exams",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    description: text(),
    locale: text().notNull().default("bn"),
    mode: examMode().notNull().default("practice"),
    status: examStatus().notNull().default("draft"),
    levelId: uuid().references(() => levels.id, { onDelete: "set null" }),
    subjectId: uuid().references(() => subjects.id, { onDelete: "set null" }),
    durationMinutes: integer().notNull().default(30),
    // Live exams: the window in which an attempt may start.
    startsAt: timestamp({ withTimezone: true }),
    endsAt: timestamp({ withTimezone: true }),
    resultPublishAt: timestamp({ withTimezone: true }),
    passMarks: numeric({ precision: 6, scale: 2, mode: "number" }),
    shuffleQuestions: boolean().notNull().default(true),
    shuffleOptions: boolean().notNull().default(true),
    maxAttempts: integer(), // null = unlimited (practice)
    // A student's own quiz built from the question bank: never listed publicly.
    custom: boolean().notNull().default(false),
    // Practice exams only: can be taken without signing in (results are kept only if the student signs in and saves).
    guestAccess: boolean().notNull().default(false),
    // Exam rules (Step 14). "bcs": negative marking for every objective question, answers lock once
    // given, result published later. negativePerWrong overrides each question's own penalty.
    preset: text().$type<"normal" | "bcs">().notNull().default("normal"),
    negativePerWrong: numeric({ precision: 6, scale: 2, mode: "number" }),
    lockAnswers: boolean().notNull().default(false),
    // Random mode (Step 14): each attempt draws this many top-level questions from the paper
    // (null = all), and a student may start at most attemptsPerDay attempts a day (Dhaka time).
    drawCount: integer(),
    attemptsPerDay: integer(),
    // Live exams with booked time slots (exam_slots): a student starts only inside the slot they booked.
    slotted: boolean().notNull().default(false),
    // Competition (live exams): students register (name for the certificate, private phone, institution) before
    // starting; when the results are out, the top meritCount get merit certificates and everyone else a
    // participation certificate (competition_certificates).
    competition: boolean().notNull().default(false),
    meritCount: smallint().notNull().default(10),
    // An institution's own competition: unlisted, and joining needs this code (unique; null = open to all).
    joinCode: text().unique(),
    // The institution this quiz belongs to (its members register without the join code).
    institutionId: uuid().references(() => institutions.id, { onDelete: "set null" }),
    // Made from an exam pattern (P6): the pattern, the syllabus node of a chapter test, and for random mode how many
    // questions each section draws per attempt (exam_questions.section indexes it).
    patternId: uuid().references((): AnyPgColumn => examPatterns.id, { onDelete: "set null" }),
    chapterId: uuid().references(() => chapters.id, { onDelete: "set null" }),
    drawPlan: jsonb().$type<number[]>(),
    // Live exams: what marks the written answers ("grade-v1" or "provider/model"), fixed by the first one marked.
    grader: text(),
    // When the maker and the owners were told that this model isn't answering.
    graderAlertAt: timestamp({ withTimezone: true }),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.mode, t.startsAt)],
);

export const examQuestions = pgTable(
  "exam_questions",
  {
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    sort: smallint().notNull().default(0),
    marksOverride: numeric({ precision: 6, scale: 2, mode: "number" }),
    // Section of a pattern-made exam (index into exams.draw_plan / the pattern's sections).
    section: smallint(),
  },
  (t) => [uniqueIndex().on(t.examId, t.questionId)],
);

/* ---------------------------------------------------------------- slots */

/**
 * Time slots of a live exam (Step 14). startsAt–endsAt is when a booked student may start;
 * capacity caps the bookings (null = no cap). booked is kept by an atomic update so two
 * students can't take the last seat.
 */
export const examSlots = pgTable(
  "exam_slots",
  {
    id: uuid().primaryKey().defaultRandom(),
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    capacity: integer(),
    booked: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.examId, t.startsAt)],
);

/** One booking per student per exam. */
export const examSlotBookings = pgTable(
  "exam_slot_bookings",
  {
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slotId: uuid()
      .notNull()
      .references(() => examSlots.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.examId, t.userId] }), index().on(t.slotId)],
);

/* ---------------------------------------------------------------- competitions */

/** A student's registration for a competition. The phone is private: staff see it, nobody else. */
export const competitionEntries = pgTable(
  "competition_entries",
  {
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: text().notNull(),
    phone: text().notNull(),
    institution: text().notNull(),
    grade: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.examId, t.userId] })],
);

/**
 * Verifiable competition certificates (/certificates/NC-…). Issued again after a regrade: the serial stays,
 * rank / kind / score are updated. Name, institution and title are copied so the certificate never changes later.
 */
export const competitionCertificates = pgTable(
  "competition_certificates",
  {
    id: uuid().primaryKey().defaultRandom(),
    serial: text().notNull(),
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text().$type<"merit" | "participation">().notNull(),
    rank: integer().notNull(),
    of: integer().notNull(),
    score: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    maxScore: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    nameOnCertificate: text().notNull(),
    institution: text().notNull(),
    examTitle: text().notNull(),
    issuedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.serial), uniqueIndex().on(t.examId, t.userId), index().on(t.examId, t.rank), index().on(t.userId)],
);

/* ---------------------------------------------------------------- attempts */

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: uuid().primaryKey().defaultRandom(),
    examId: uuid()
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    // null for a guest attempt (exams with guestAccess) until a signed-in student saves it.
    userId: text().references(() => users.id, { onDelete: "cascade" }),
    // Random id from the guest's httpOnly cookie (nd_guest); cleared when the attempt is saved to an account.
    guestId: text(),
    attemptNo: integer().notNull().default(1),
    status: attemptStatus().notNull().default("in_progress"),
    // Server-side clock: the browser timer is display only.
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    submittedAt: timestamp({ withTimezone: true }),
    gradedAt: timestamp({ withTimezone: true }),
    // Per-student question and option order: { questions: [id], options: { [qid]: [optionId] }, marks: { [qid]: marks } }
    // (marks: set since the Durable Object exam path, where answer rows are written only at submission)
    // locked / negative: the exam's rules when the attempt started, so later edits don't change a running
    // attempt. locked = single-answer questions whose answer can't change once given.
    // rubrics: { [qid]: rubricId } of the AI-marked questions, as they were at the start.
    layout: jsonb().$type<{ questions: string[]; options: Record<string, string[]>; marks?: Record<string, number>; locked?: string[]; negative?: number | null; rubrics?: Record<string, string> }>().notNull(),
    objectiveScore: numeric({ precision: 8, scale: 2, mode: "number" }).notNull().default(0),
    subjectiveScore: numeric({ precision: 8, scale: 2, mode: "number" }).notNull().default(0),
    totalScore: numeric({ precision: 8, scale: 2, mode: "number" }).notNull().default(0),
    maxScore: numeric({ precision: 8, scale: 2, mode: "number" }).notNull().default(0),
    // Who pays for the AI marking of the written answers ("credits": the student's AI credits, how many below;
    // null: nothing to mark, or it waits). Answers nobody pays for yet have the status "waiting".
    gradingPayer: text().$type<"platform" | "credits">(),
    gradingCredits: integer().notNull().default(0),
    // Some of its marks come from the student's own AI: never in ranks, pass marks, reports or the coach (lib/exam/own-mark).
    ownAi: boolean().notNull().default(false),
    // Suspicious activity (tab switches, paste) for live exams.
    events: jsonb().$type<{ at: string; type: string }[]>().notNull().default([]),
    // Answer rows moved to R2 (lib/exam/archive.ts): practice after 90 days, live after 12 months.
    // Scores, layout and this pointer stay here; the archive file's SHA-256 is checked on every read.
    archivedAt: timestamp({ withTimezone: true }),
    archiveKey: text(),
    archiveSha256: text(),
    // The student removed it from their own results (dashboard). Kept for rankings, stats and points.
    hiddenAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    uniqueIndex().on(t.examId, t.userId, t.attemptNo),
    index().on(t.userId, t.startedAt),
    index().on(t.status, t.expiresAt),
    index().on(t.guestId),
    index("exam_attempts_archive_due_idx").on(t.submittedAt).where(sql`archived_at is null and status = 'graded' and user_id is not null`),
  ],
);

export type AnswerResponse =
  | { optionIds: string[] } // mcq_single / mcq_multi / true_false
  | { text: string } // fill_blank / short_answer / grammar / written / comprehension / creative
  | { blanks: string[] } // multi-blank fill
  | { value: string } // numeric (kept as string to avoid float surprises)
  | { pairs: Record<string, string> }; // matching

export const attemptAnswers = pgTable(
  "attempt_answers",
  {
    id: uuid().primaryKey().defaultRandom(),
    attemptId: uuid()
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    response: jsonb().$type<AnswerResponse>(),
    savedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    score: numeric({ precision: 6, scale: 2, mode: "number" }),
    maxScore: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    status: answerStatus().notNull().default("pending"),
    gradedBy: gradedBy(),
    feedback: text(),
    // Time the student spent on this question (summed by the runner) and the "review later" flag.
    timeSpentMs: integer().notNull().default(0),
    flagged: boolean().notNull().default(false),
  },
  (t) => [uniqueIndex().on(t.attemptId, t.questionId), index().on(t.status)],
);

/** Questions a student saved to revise later (only from finished practice attempts). */
export const questionBookmarks = pgTable(
  "question_bookmarks",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    // The student's own revision note on this question.
    note: text(),
    /** Their own collection it is in, if any. */
    folderId: uuid().references(() => questionFolders.id, { onDelete: "set null" }),
    /** Taken off the list: 30 days in the Trash. */
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

/** A member's own collections of saved questions. Deleting one leaves its questions saved. */
export const questionFolders = pgTable(
  "question_folders",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

/** Choices of "own practice" kept under a name; the one without a name is what they last did. */
export const practiceSets = pgTable(
  "practice_sets",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text(),
    setup: jsonb().$type<Record<string, unknown>>().notNull(),
    trashedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    usedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId), uniqueIndex("practice_sets_last_idx").on(t.userId).where(sql`${t.name} is null`)],
);

/* ---------------------------------------------------------------- grading */

/** Queue bookkeeping in Postgres: Cloudflare Queues delivers, this table is the source of truth. */
export const gradingJobs = pgTable(
  "grading_jobs",
  {
    id: uuid().primaryKey().defaultRandom(),
    answerId: uuid()
      .notNull()
      .unique()
      .references(() => attemptAnswers.id, { onDelete: "cascade" }),
    status: jobStatus().notNull().default("queued"),
    tries: integer().notNull().default(0),
    // "user": the student asked for their own AI (lib/exam/own-mark).
    payer: text().$type<"platform" | "user">().notNull().default("platform"),
    lockedAt: timestamp({ withTimezone: true }),
    lastError: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.status, t.updatedAt)],
);

export const gradingResults = pgTable(
  "grading_results",
  {
    id: uuid().primaryKey().defaultRandom(),
    answerId: uuid()
      .notNull()
      .references(() => attemptAnswers.id, { onDelete: "cascade" }),
    provider: text().notNull(), // "rule", "gemini", "deepseek", "groq"
    model: text(),
    promptVersion: text(),
    rubricId: uuid().references(() => rubrics.id, { onDelete: "set null" }),
    score: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    maxScore: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    criteria: jsonb().$type<{ name: string; score: number; maxScore: number; reason?: string }[]>(),
    feedback: text(),
    confidence: numeric({ precision: 4, scale: 3, mode: "number" }),
    inputTokens: integer(),
    outputTokens: integer(),
    latencyMs: integer(),
    raw: jsonb(),
    // Whose AI marked it: "platform" or "user" (the student's own).
    payer: text().notNull().default("platform"),
    // grade-v2: the verdict on every check, the key of the remembered verdict, and whether it came from memory.
    checks: jsonb().$type<{ id: string; verdict: "met" | "partial" | "not_met"; evidence: string; reason: string; unsure: boolean }[]>(),
    verdictKey: text(),
    remembered: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.answerId), index().on(t.provider, t.createdAt)],
);

/**
 * grade-v2: the verdict on an answer, for identical answers to the same question (same rubric version, prompt and
 * marks; `key` is their SHA-256). Only the platform's own model writes here, never a student's own AI.
 * No student is named.
 */
export const gradingVerdicts = pgTable(
  "grading_verdicts",
  {
    key: text().primaryKey(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    score: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    criteria: jsonb().$type<{ name: string; score: number; maxScore: number; reason?: string }[]>(),
    checks: jsonb().$type<{ id: string; verdict: "met" | "partial" | "not_met"; evidence: string; reason: string; unsure: boolean }[]>(),
    feedback: text().notNull().default(""),
    provider: text().notNull(),
    model: text().notNull(),
    /** A teacher changed the mark of such an answer: `score` is the teacher's. */
    correctedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.questionId)],
);

/** A practice answer judged by checks beside its real mark, before that way is switched on (lib/exam/shadow.ts). The student never sees it. */
export const gradingShadows = pgTable(
  "grading_shadows",
  {
    answerId: uuid()
      .primaryKey()
      .references(() => attemptAnswers.id, { onDelete: "cascade" }),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    provider: text(),
    model: text(),
    promptVersion: text().notNull(),
    oldScore: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    /** Null: no usable reply (`problem`). */
    newScore: numeric({ precision: 6, scale: 2, mode: "number" }),
    maxScore: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    unsure: boolean().notNull().default(false),
    checks: jsonb().$type<{ id: string; verdict: "met" | "partial" | "not_met"; evidence: string; reason: string; unsure: boolean }[]>(),
    problem: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.createdAt), index().on(t.questionId)],
);

export const gradingReviews = pgTable(
  "grading_reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    answerId: uuid()
      .notNull()
      .references(() => attemptAnswers.id, { onDelete: "cascade" }),
    // Null once the reviewer's account is gone; the review itself stays.
    reviewerId: text().references(() => users.id, { onDelete: "set null" }),
    oldScore: numeric({ precision: 6, scale: 2, mode: "number" }),
    newScore: numeric({ precision: 6, scale: 2, mode: "number" }).notNull(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.answerId)],
);

/**
 * An explanation made by AI for a question that has none (lib/exam/explain). Nobody but staff sees it until
 * somebody approves it: then it goes into `questions.explanation`.
 * solve: waits to be solved blind · write: solved as the key says, waits for its text · draft: to be read ·
 * key: the AI came to another answer, a person looks at the answer key · approved · rejected · failed.
 */
export const questionExplanations = pgTable(
  "question_explanations",
  {
    questionId: uuid()
      .primaryKey()
      .references(() => questions.id, { onDelete: "cascade" }),
    state: text().$type<"solve" | "write" | "draft" | "key" | "approved" | "rejected" | "failed">().notNull().default("solve"),
    /** In a batch on its way, since. */
    sentAt: timestamp({ withTimezone: true }),
    tries: smallint().notNull().default(0),
    text: text(),
    /** What the AI answered by itself, how sure it was (0..1) and what it found wrong with the question. */
    solved: text(),
    sure: real(),
    note: text(),
    /** Hash of the question and its key at that time. */
    basis: text().notNull(),
    model: text(),
    version: text().notNull(),
    reviewedBy: text().references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.state, t.updatedAt)],
);
