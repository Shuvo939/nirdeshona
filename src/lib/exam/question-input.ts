import { z } from "zod";

import { CRITERIA_MESSAGES, criteriaProblem } from "@/lib/grading/criteria";

import { gapCount } from "./blanks";

/*
 * Shape of the question editor's payload (shared by the client form and the server action).
 * Stimulus types (creative, comprehension) carry `parts`; other types carry their own key/options/rubric.
 */

export const QUESTION_TYPES = [
  "mcq_single",
  "mcq_multi",
  "true_false",
  "fill_blank",
  "short_answer",
  "numeric",
  "grammar",
  "written",
  "comprehension",
  "creative",
  "matching",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const STIMULUS_TYPES: QuestionType[] = ["creative", "comprehension"];
export const OPTION_TYPES: QuestionType[] = ["mcq_single", "mcq_multi", "true_false", "matching"];

export const TYPE_LABELS: Record<QuestionType, string> = {
  mcq_single: "MCQ (one answer)",
  mcq_multi: "MCQ (several answers)",
  true_false: "True / False",
  fill_blank: "Fill in the blank",
  short_answer: "Short answer",
  numeric: "Numeric",
  grammar: "Grammar (narration, voice…)",
  written: "Written / essay",
  comprehension: "Comprehension (passage + parts)",
  creative: "সৃজনশীল (stimulus + ক/খ/গ/ঘ)",
  matching: "Matching",
};

/** Sensible default evaluation per type. */
export function defaultEvaluation(type: QuestionType): "rule" | "ai" | "hybrid" {
  if (["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric", "matching"].includes(type)) return "rule";
  if (type === "short_answer" || type === "grammar") return "hybrid";
  return "ai";
}

const lines = z
  .array(z.string().trim().max(1000))
  .max(50)
  .transform((a) => a.filter(Boolean));

export const RubricInput = z.object({
  modelAnswer: z.string().trim().max(10_000).default(""),
  keyPoints: lines.default([]),
  criteria: z
    .array(z.object({ name: z.string().trim().min(1).max(80), maxScore: z.coerce.number().min(0.5).max(100), description: z.string().trim().max(300).optional() }))
    .max(10)
    .default([]),
  acceptedAlternatives: z.string().trim().max(5000).optional(),
  deductions: z.string().trim().max(2000).optional(),
});

export const OptionInput = z.object({
  id: z.uuid().optional(),
  text: z.string().trim().min(1, "Option text is empty").max(2000),
  isCorrect: z.boolean().default(false),
  matchKey: z.string().trim().max(500).optional(),
  // Why it's right or wrong (shown with the result).
  explanation: z.string().trim().max(1000).optional(),
});

export const KeyInput = z.object({
  accepted: lines.default([]),
  patterns: lines.default([]),
  numericValue: z.coerce.number().optional().nullable(),
  tolerance: z.coerce.number().min(0).default(0),
  caseSensitive: z.boolean().default(false),
  partialCredit: z.boolean().default(true),
  // Gap questions: per-gap explanation and marks share (gap 1 = [0]).
  gapNotes: z.array(z.string().trim().max(1000)).max(20).optional(),
  gapMarks: z.array(z.coerce.number().min(0).max(100)).max(20).optional(),
});

/** Answer-area layout (questions.display, lib/exam/blanks.ts). */
export const DisplayInput = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("cloze"), mode: z.enum(["type", "box", "drag"]).default("type"), bank: z.array(z.string().trim().min(1).max(300)).max(40).optional() }),
    z.object({ kind: z.literal("table"), head: z.array(z.string().trim().max(300)).max(8).optional(), rows: z.array(z.array(z.string().trim().max(500)).min(1).max(8)).min(1).max(20) }),
    z.object({ kind: z.literal("flow"), steps: z.array(z.string().trim().min(1).max(500)).min(2).max(12) }),
    z.object({ kind: z.literal("order") }),
  ])
  .nullable()
  .optional();

export const PartInput = z.object({
  id: z.uuid().optional(),
  partLabel: z.string().trim().min(1).max(8),
  // Objective parts (MCQ, true/false, matching) let one passage carry MCQs too (English reading, unseen passages).
  type: z.enum(["written", "short_answer", "grammar", "fill_blank", "numeric", "mcq_single", "true_false", "matching"]).default("written"),
  stem: z.string().trim().min(1, "Part question is empty").max(5000),
  marks: z.coerce.number().min(0.5).max(100),
  evaluation: z.enum(["rule", "ai", "hybrid", "manual"]).default("ai"),
  rubric: RubricInput.optional(),
  key: KeyInput.optional(),
  options: z.array(z.lazy(() => OptionInput)).max(12).default([]),
  display: DisplayInput,
});

/** Where a question comes from (question_sources). `verified`: a person checked it against the source. */
export const SOURCE_KINDS = ["past_paper", "book", "ai", "teacher"] as const;
export const QUESTION_STATUSES = ["draft", "ai_checked", "review", "active", "rejected", "retired"] as const;
export const SourceInput = z.object({
  id: z.uuid().optional(),
  kind: z.enum(SOURCE_KINDS),
  authority: z.string().trim().max(80).optional(),
  exam: z.string().trim().max(120).optional(),
  year: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  paperRef: z.string().trim().max(120).optional(),
  fileKey: z.string().trim().max(300).optional(),
  page: z.coerce.number().int().min(1).max(5000).optional().nullable(),
  note: z.string().trim().max(500).optional(),
  verified: z.boolean().default(false),
});

export const QuestionInput = z
  .object({
    id: z.uuid().optional(),
    type: z.enum(QUESTION_TYPES),
    evaluation: z.enum(["rule", "ai", "hybrid", "manual"]),
    language: z.enum(["bn", "en"]),
    levelId: z.uuid().nullable().optional(),
    subjectId: z.uuid().nullable().optional(),
    chapterId: z.uuid().nullable().optional(),
    topic: z.string().trim().max(120).optional(),
    stem: z.string().trim().min(1, "Question text is required").max(20_000),
    marks: z.coerce.number().min(0).max(100),
    negativeMarks: z.coerce.number().min(0).max(100).default(0),
    difficulty: z.enum(["easy", "medium", "hard"]),
    board: z.string().trim().max(60).optional(),
    examYear: z.coerce.number().int().min(1972).max(2100).optional().nullable(),
    explanation: z.string().trim().max(5000).optional(),
    status: z.enum(QUESTION_STATUSES),
    options: z.array(OptionInput).max(12).default([]),
    key: KeyInput.optional(),
    rubric: RubricInput.optional(),
    parts: z.array(PartInput).max(10).default([]),
    display: DisplayInput,
    sources: z.array(SourceInput).max(10).default([]),
    // Why it was changed (kept in the edit history).
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type === "mcq_single" || q.type === "true_false") {
      if (q.options.length < 2) ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least two options" });
      if (q.options.filter((o) => o.isCorrect).length !== 1) ctx.addIssue({ code: "custom", path: ["options"], message: "Mark exactly one correct option" });
    }
    if (q.type === "mcq_multi") {
      if (q.options.length < 2) ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least two options" });
      if (!q.options.some((o) => o.isCorrect)) ctx.addIssue({ code: "custom", path: ["options"], message: "Mark at least one correct option" });
    }
    if (q.type === "matching" && q.options.filter((o) => o.matchKey).length < 2) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Give at least two pairs" });
    }
    if (q.type === "numeric" && (q.key?.numericValue === undefined || q.key?.numericValue === null)) {
      ctx.addIssue({ code: "custom", path: ["key"], message: "Give the correct number" });
    }
    if ((q.type === "fill_blank" || ((q.type === "short_answer" || q.type === "grammar") && q.evaluation === "rule")) && !q.key?.accepted.length && !q.key?.patterns.length) {
      ctx.addIssue({ code: "custom", path: ["key"], message: "Give at least one accepted answer" });
    }
    if (q.type === "fill_blank") {
      const gaps = gapCount(q.stem, q.display);
      if (gaps > 0 && (q.key?.accepted.length ?? 0) !== gaps)
        ctx.addIssue({ code: "custom", path: ["key"], message: `The text has ${gaps} gap(s): give one line of accepted answers per gap (alternatives joined with ||)` });
      if ((q.display?.kind === "table" || q.display?.kind === "flow") && gaps === 0) ctx.addIssue({ code: "custom", path: ["display"], message: "Mark the gaps in the table / flow chart as [[1]], [[2]] …" });
    }
    q.parts.forEach((p, i) => {
      if ((p.type === "mcq_single" || p.type === "true_false") && (p.options.length < 2 || p.options.filter((o) => o.isCorrect).length !== 1))
        ctx.addIssue({ code: "custom", path: ["parts", i, "options"], message: `Part ${p.partLabel}: give at least two options and mark exactly one correct` });
      if (p.type === "matching" && p.options.filter((o) => o.matchKey).length < 2) ctx.addIssue({ code: "custom", path: ["parts", i, "options"], message: `Part ${p.partLabel}: give at least two pairs` });
    });
    // Live questions the AI may mark need criteria that add up to their marks (drafts can wait).
    if (q.status === "active") {
      const own = criteriaProblem(q, q.rubric?.criteria);
      if (own) ctx.addIssue({ code: "custom", path: ["rubric"], message: CRITERIA_MESSAGES[own] });
      q.parts.forEach((p, i) => {
        const bad = criteriaProblem(p, p.rubric?.criteria);
        if (bad) ctx.addIssue({ code: "custom", path: ["parts", i, "rubric"], message: `Part ${p.partLabel}: ${CRITERIA_MESSAGES[bad]}` });
      });
    }
    if (STIMULUS_TYPES.includes(q.type) && q.parts.length === 0) {
      ctx.addIssue({ code: "custom", path: ["parts"], message: "Add at least one part" });
    }
    if (["written"].includes(q.type) && q.evaluation === "ai" && !q.rubric?.modelAnswer && !q.rubric?.keyPoints.length) {
      ctx.addIssue({ code: "custom", path: ["rubric"], message: "AI grading needs a model answer or key points" });
    }
  });

export type QuestionPayload = z.input<typeof QuestionInput>;

/** Standard সৃজনশীল parts (SSC/HSC pattern). */
export const CREATIVE_TEMPLATE = [
  { partLabel: "ক", marks: 1, criteria: [{ name: "জ্ঞান", maxScore: 1 }] },
  { partLabel: "খ", marks: 2, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }] },
  { partLabel: "গ", marks: 3, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }, { name: "প্রয়োগ", maxScore: 1 }] },
  { partLabel: "ঘ", marks: 4, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }, { name: "প্রয়োগ", maxScore: 1 }, { name: "উচ্চতর দক্ষতা", maxScore: 1 }] },
];
