import { list, STRING, type JsonSchema, type Problem } from "@/lib/ai/contract";
import { sumsRight } from "@/lib/help/same";
import type { TutorMode } from "@/lib/ict/tutor-rules";

/*
 * What an AI answer brings along so that nobody has to ask AI for it again (lib/help/learned): the question
 * in full, other ways of asking it, the rule of a sum. In the same reply, so it costs no call of its own.
 */
export type ToKeep = { /** "" = only for this person. */ question: string; asks: string[]; rule: string; changes: boolean };
export const NOTHING: ToKeep = { question: "", asks: [], rule: "", changes: false };

/** Hints, tests, somebody's own code or writing: about this person only. */
const KEEPS: ReadonlySet<TutorMode> = new Set<TutorMode>(["explain", "solve", "steps", "example"]);
export const keepsMode = (mode: TutorMode | undefined) => KEEPS.has(mode ?? "explain");

export const KEEP_SHAPE: Record<"question" | "asks" | "rule" | "changes", JsonSchema> = { question: STRING, asks: list(STRING), rule: STRING, changes: { type: "boolean" } };
export const KEEP_JSON = '"question": string, "asks": string[], "rule": string, "changes": boolean';

export function keepAsk(mode?: TutorMode): string {
  if (!keepsMode(mode)) return 'Give "question": "", "asks": [], "rule": "", "changes": false.';
  return [
    "Besides the answer, fill in these, so that others who ask the same get this answer at once:",
    '"question": what was asked, in full, so that it stands on its own for somebody who has seen neither this conversation nor the photo (a question from a photo: as printed, with every number, option and condition), in the language of the answer, nothing personal in it. "" when the answer is only about this student, their own writing, their health, feelings, a legal matter or anything private, or when they asked for something untrue or made up.',
    '"asks": 4 short other ways in which people ask exactly this, with the same numbers: two in the language of the answer, one in English, one in Bangla written in Latin letters. [] when "question" is "".',
    '"rule": only when the question is a sum with one number as its answer: "formula; unit; the rule in words", the formula with n1, n2 … for the numbers of "question" in the order they stand in it and only + - * / ^ ( ) sqrt. Example: "n1*n2/100; টাকা; মুনাফা = আসল × হার ÷ ১০০". Otherwise "".',
    '"changes": true when the answer will be out of date within a year (who holds an office, a price, a rate, a date to come).',
  ].join("\n");
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export function readKeep(raw: Record<string, unknown>): ToKeep {
  return { question: str(raw.question, 900), asks: Array.isArray(raw.asks) ? raw.asks.map((a) => str(a, 200)).filter(Boolean).slice(0, 6) : [], rule: str(raw.rule, 300), changes: raw.changes === true };
}

/** A sum written out in the answer that doesn't come out: worth writing it again. */
export const sumProblems = (answer: string): Problem[] => (sumsRight(answer) ? [] : [{ code: "sum", say: "A sum written in the answer does not come out as it says. Work every step again.", minor: true }]);

