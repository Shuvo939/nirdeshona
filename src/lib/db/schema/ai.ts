import { boolean, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";
import { questions } from "./exam";

/*
 * The model test (/admin/ai/models, lib/ai/eval): does a model mark like our teachers, and do its answers pass the
 * tools' checks? Real answers are kept only here, without any name, never in the repository.
 */

type Verdicts = Record<string, "met" | "partial" | "not_met">;

/** A written answer judged by two teachers, check by check. `final` is what they agreed on; until then it isn't used. */
export const aiEvalSamples = pgTable(
  "ai_eval_samples",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    /** The rubric version the verdicts belong to. */
    rubricId: uuid().notNull(),
    subject: text().notNull(),
    answer: text().notNull(),
    first: jsonb().$type<Verdicts>().notNull(),
    firstBy: text().references(() => users.id, { onDelete: "set null" }),
    second: jsonb().$type<Verdicts>(),
    secondBy: text().references(() => users.id, { onDelete: "set null" }),
    final: jsonb().$type<Verdicts>(),
    active: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.questionId), index().on(t.active, t.createdAt)],
);

export type EvalNumbers = {
  samples: number;
  valid: number;
  firstTry: number;
  agree: number | null;
  close: number | null;
  baseClose: number | null;
  bias: number | null;
  same: number | null;
};

/** One model on one tool. origin: "fixture" = made-up samples in the code (a dry run), "teacher" = judged by teachers. */
export const aiEvalRuns = pgTable(
  "ai_eval_runs",
  {
    id: uuid().primaryKey().defaultRandom(),
    provider: text().notNull(),
    model: text().notNull(),
    tool: text().notNull(), // marking | pdf | tutor | ict-tutor | summary | quizmaker | coach | writing
    promptVersion: text().notNull(),
    origin: text().$type<"fixture" | "teacher">().notNull(),
    status: text().$type<"running" | "done" | "stopped">().notNull().default("running"),
    total: integer().notNull(),
    done: integer().notNull().default(0),
    numbers: jsonb().$type<EvalNumbers>(),
    holdout: jsonb().$type<EvalNumbers>(),
    bySubject: jsonb().$type<Record<string, EvalNumbers>>(),
    passed: boolean(),
    /** Marking: the subjects this model may mark. */
    passedSubjects: text().array().notNull().default([]),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.provider, t.model, t.tool, t.createdAt), index().on(t.createdAt)],
);

export const aiEvalItems = pgTable(
  "ai_eval_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    runId: uuid()
      .notNull()
      .references(() => aiEvalRuns.id, { onDelete: "cascade" }),
    sample: text().notNull(),
    repeat: integer().notNull().default(0),
    subject: text().notNull(),
    /** Usable in the end (after the one retry), and at the first try. */
    valid: boolean().notNull(),
    firstTry: boolean().notNull(),
    problems: text().array().notNull().default([]),
    /** Marking only: the model's verdicts and mark, and the teachers'. */
    verdicts: jsonb().$type<Verdicts>(),
    expected: jsonb().$type<Verdicts>(),
    score: numeric({ precision: 6, scale: 2, mode: "number" }),
    expectedScore: numeric({ precision: 6, scale: 2, mode: "number" }),
    /** Other tools: the answer, for a person to read and approve. */
    output: text(),
    approved: boolean(),
    inputTokens: integer(),
    outputTokens: integer(),
    latencyMs: integer(),
  },
  (t) => [uniqueIndex().on(t.runId, t.sample, t.repeat)],
);
