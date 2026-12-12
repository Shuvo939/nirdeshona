import { z } from "zod";

import type { SurveyAnswer, SurveyQuestion } from "@/lib/db/schema/surveys";

export type { SurveyAnswer, SurveyOption, SurveyQuestion } from "@/lib/db/schema/surveys";

export const SURVEY_STATUSES = ["draft", "open", "closed"] as const;
export const AUDIENCES = ["all", "members"] as const;
export const QUESTION_KINDS = ["single", "multi", "rating", "short", "long"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export const MAX_QUESTIONS = 20;
export const MAX_OPTIONS = 10;
export const RATING_MAX = 5;
/** Guest answers per survey from one connection in 24 hours (shared connections are common, so not 1). */
export const GUEST_PER_DAY = 3;
export const TEXT_MAX = { short: 200, long: 3000 } as const;

export const isChoice = (k: string) => k === "single" || k === "multi";
export const isText = (k: string) => k === "short" || k === "long";

const id = z.string().regex(/^[a-z0-9]{1,12}$/);
const OptionInput = z.object({ id, bn: z.string().trim().min(1, "Every option needs a Bangla label").max(160), en: z.string().trim().max(160).default("") });
const QuestionInput = z
  .object({
    id,
    kind: z.enum(QUESTION_KINDS),
    bn: z.string().trim().min(3, "Every question needs Bangla text").max(300),
    en: z.string().trim().max(300).default(""),
    required: z.boolean().default(false),
    options: z.array(OptionInput).max(MAX_OPTIONS, `At most ${MAX_OPTIONS} options`).default([]),
  })
  .transform((q) => ({ ...q, options: isChoice(q.kind) ? q.options : [] }))
  .refine((q) => !isChoice(q.kind) || q.options.length >= 2, "A choice question needs at least two options")
  .refine((q) => new Set(q.options.map((o) => o.id)).size === q.options.length, "Option ids repeat");

export const QuestionsInput = z
  .array(QuestionInput)
  .min(1, "Add at least one question")
  .max(MAX_QUESTIONS, `At most ${MAX_QUESTIONS} questions`)
  .refine((qs) => new Set(qs.map((q) => q.id)).size === qs.length, "Question ids repeat");

/** Parses the editor's JSON; returns the questions or the first problem in plain English. */
export function parseQuestions(json: string): { questions: SurveyQuestion[] } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "The questions could not be read" };
  }
  const r = QuestionsInput.safeParse(raw);
  if (!r.success) {
    const i = r.error.issues[0];
    const at = typeof i.path[0] === "number" ? `Question ${i.path[0] + 1}: ` : "";
    return { error: at + i.message };
  }
  return { questions: r.data };
}

/**
 * Once answers exist, a question may be reworded and questions or options added, but nothing answered may
 * disappear or change kind. Returns the problem, or null when the edit is safe.
 */
export function compatibleEdit(old: SurveyQuestion[], next: SurveyQuestion[]): string | null {
  for (const q of old) {
    const n = next.find((x) => x.id === q.id);
    if (!n) return `“${q.bn}” already has answers and can't be removed`;
    if (n.kind !== q.kind) return `“${q.bn}” already has answers; its type can't change`;
    for (const o of q.options) if (!n.options.some((x) => x.id === o.id)) return `An option of “${q.bn}” already has answers and can't be removed`;
  }
  return null;
}

export type AnswerError = "required" | "invalid";

/** Checks one response against the questions; unknown keys are dropped and empty optional answers left out. */
export function validateAnswers(questions: SurveyQuestion[], raw: unknown): { answers: Record<string, SurveyAnswer> } | { errors: Record<string, AnswerError> } {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const answers: Record<string, SurveyAnswer> = {};
  const errors: Record<string, AnswerError> = {};
  for (const q of questions) {
    const v = input[q.id];
    const empty = v == null || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (q.required) errors[q.id] = "required";
      continue;
    }
    const ids = new Set(q.options.map((o) => o.id));
    if (q.kind === "single") {
      if (typeof v === "string" && ids.has(v)) answers[q.id] = v;
      else errors[q.id] = "invalid";
    } else if (q.kind === "multi") {
      const list = Array.isArray(v) ? v : [v];
      if (list.every((x) => typeof x === "string" && ids.has(x))) answers[q.id] = [...new Set(list as string[])];
      else errors[q.id] = "invalid";
    } else if (q.kind === "rating") {
      const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
      if (Number.isInteger(n) && n >= 1 && n <= RATING_MAX) answers[q.id] = n;
      else errors[q.id] = "invalid";
    } else {
      const s = typeof v === "string" ? v.trim() : "";
      if (!s) {
        if (q.required) errors[q.id] = "required";
      } else if (s.length > TEXT_MAX[q.kind]) errors[q.id] = "invalid";
      else answers[q.id] = s;
    }
  }
  return Object.keys(errors).length ? { errors } : { answers };
}

/** A survey takes answers while open and not past its last day. */
export function acceptsResponses(s: { status: string; closesOn: string | null }, today: string): boolean {
  return s.status === "open" && (!s.closesOn || s.closesOn >= today);
}

/** "Exam habits 2027" → "exam-habits-2027"; non-Latin titles fall back to "survey". */
export function surveySlug(title: string): string {
  const s = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return s || "survey";
}

export type QuestionResult =
  | { id: string; kind: "single" | "multi"; answered: number; counts: Record<string, number> }
  | { id: string; kind: "rating"; answered: number; counts: Record<string, number>; average: number | null }
  | { id: string; kind: "short" | "long"; answered: number };

/** Turns grouped (question, value, count) rows into per-question totals. `answered` counts responses, not picks. */
export function buildResults(questions: SurveyQuestion[], rows: { qid: string; v: string; n: number }[], answeredBy: Record<string, number>): QuestionResult[] {
  return questions.map((q) => {
    const answered = answeredBy[q.id] ?? 0;
    if (isText(q.kind)) return { id: q.id, kind: q.kind as "short" | "long", answered };
    const counts: Record<string, number> = {};
    for (const r of rows) if (r.qid === q.id) counts[r.v] = (counts[r.v] ?? 0) + r.n;
    if (q.kind === "rating") {
      let sum = 0;
      let n = 0;
      for (const [k, c] of Object.entries(counts)) {
        sum += Number(k) * c;
        n += c;
      }
      return { id: q.id, kind: "rating", answered, counts, average: n ? Math.round((sum / n) * 10) / 10 : null };
    }
    return { id: q.id, kind: q.kind as "single" | "multi", answered, counts };
  });
}
