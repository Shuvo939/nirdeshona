import type { RubricCriterion } from "@/lib/db/schema";

/*
 * Marking criteria (rubrics.criteria): what an AI-marked answer earns its marks for. A question the AI may mark
 * can be active only with criteria that add up to its marks; every place that activates a question asks here.
 */

/** Kinds that only carry a passage or stimulus: their parts are answered and graded, never they themselves. */
const STIMULUS = new Set(["creative", "comprehension"]);
export const isStimulus = (type: string) => STIMULUS.has(type);

type Q = { type: string; evaluation: string; marks: number };

export const needsCriteria = (q: Pick<Q, "type" | "evaluation">) => !isStimulus(q.type) && (q.evaluation === "ai" || q.evaluation === "hybrid");

/** Why this question can't be active yet, or null. */
export function criteriaProblem(q: Q, criteria: Pick<RubricCriterion, "maxScore">[] | null | undefined): "missing" | "sum" | null {
  if (!needsCriteria(q)) return null;
  if (!criteria?.length) return "missing";
  return Math.abs(criteria.reduce((s, c) => s + Number(c.maxScore), 0) - Number(q.marks)) < 0.001 ? null : "sum";
}

export const CRITERIA_MESSAGES = {
  missing: "An active question marked by AI needs marking criteria",
  sum: "The criteria must add up to the question's marks",
} as const;

/** Up to this many marks, an answer without key points is judged as one whole. */
const WHOLE_MAX = 2;

/**
 * Criteria from key points: the marks shared in half-mark steps, the first points getting the extra ones, always
 * adding up exactly. More points than half marks: neighbouring points share a criterion. No points: one criterion
 * for a short answer (2 marks at most), none for a longer one, so it can't go live unmarked.
 */
export function splitMarks(marks: number, points: string[], language: string): RubricCriterion[] {
  const named = points.map((p) => p.trim()).filter(Boolean);
  if (marks <= 0) return [];
  if (!named.length) return marks <= WHOLE_MAX ? [{ name: language === "en" ? "Correct answer" : "সঠিক উত্তর", maxScore: marks }] : [];
  const steps = marks * 2;
  // Marks that aren't whole halves (0.25) can't be shared.
  const n = Number.isInteger(steps) ? Math.min(named.length, steps, 10) : 1;
  return Array.from({ length: n }, (_, i) => {
    const group = named.slice(Math.floor((i * named.length) / n), Math.floor(((i + 1) * named.length) / n));
    return { name: group.join("; ").slice(0, 80), maxScore: n === 1 ? marks : (Math.floor(steps / n) + (i < steps % n ? 1 : 0)) / 2 };
  });
}
