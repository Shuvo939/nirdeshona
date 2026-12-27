import type { RubricCheck, RubricCriterion } from "@/lib/db/schema";

/*
 * Rubric checks (rubrics.criteria[].checks): the small yes/no conditions `grade-v2` marks by. The AI only says
 * whether each one is met; the marks are added here. Pure, shared by the editor, the server and the tests.
 */

export type CheckVerdict = "met" | "partial" | "not_met";

export const allChecks = (criteria: RubricCriterion[]): RubricCheck[] => criteria.flatMap((c) => c.checks ?? []);

const same = (a: number, b: number) => Math.abs(a - b) < 0.001;
const sum = (list: { marks: number }[]) => list.reduce((s, c) => s + Number(c.marks), 0);

/** Why these checks can't be used (for a person to read), or null. Criteria without any checks are also a problem. */
export function checksProblem(criteria: RubricCriterion[], marks: number): string | null {
  if (!criteria.length) return "There are no criteria";
  const seen = new Set<string>();
  for (const c of criteria) {
    const checks = c.checks ?? [];
    if (!checks.length) return `“${c.name}” has no checks`;
    for (const k of checks) {
      if (!k.id.trim() || !k.text.trim()) return `“${c.name}”: every check needs an id and a text`;
      if (seen.has(k.id)) return `Check id “${k.id}” is used twice`;
      if (!(k.marks > 0)) return `Check “${k.id}” has no marks`;
      // Only on an earlier check, so there can be no circle.
      if (k.dependsOn && !seen.has(k.dependsOn)) return `Check “${k.id}” depends on “${k.dependsOn}”, which must come before it`;
      seen.add(k.id);
    }
    if (!same(sum(checks), c.maxScore)) return `The checks of “${c.name}” add up to ${sum(checks)}, not ${c.maxScore}`;
  }
  const total = criteria.reduce((s, c) => s + Number(c.maxScore), 0);
  return same(total, marks) ? null : `The criteria add up to ${total}, not ${marks}`;
}

type Rubric = { criteria: RubricCriterion[]; checksStatus: string };

/** May `grade-v2` mark with this rubric? Only checks a teacher approved, adding up to the marks of this exam. */
export const readyForChecks = (r: Rubric | null | undefined, marks: number): r is Rubric => !!r && r.checksStatus === "approved" && checksProblem(r.criteria, marks) === null;

/**
 * An editor that doesn't know about checks sends criteria without them: keep the old ones where the criterion is
 * the same (name and marks), so saving a question never loses them. A changed criterion needs new checks.
 */
export function keepChecks(next: RubricCriterion[], old: RubricCriterion[] | undefined): RubricCriterion[] {
  return next.map((c) => {
    if (c.checks) return c;
    const was = old?.find((o) => o.name === c.name && same(o.maxScore, c.maxScore));
    return was?.checks ? { ...c, checks: was.checks } : c;
  });
}

/** Equal whatever order the keys are in: jsonb gives them back in its own order. */
export function sameCriteria(a: RubricCriterion[], b: RubricCriterion[]): boolean {
  const flat = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(flat) : v && typeof v === "object" ? Object.entries(v).filter(([, x]) => x !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, x]) => [k, flat(x)]) : v;
  return JSON.stringify(flat(a)) === JSON.stringify(flat(b));
}

export type ScoredCriterion = { name: string; score: number; maxScore: number; reason?: string };

const cents = (n: number) => Math.round(n * 100) / 100;

/** The marks: met = full, partial = half, not met = nothing; a check whose `dependsOn` isn't met earns nothing. */
export function scoreChecks(criteria: RubricCriterion[], verdicts: Map<string, { verdict: CheckVerdict; reason?: string }>): { score: number; criteria: ScoredCriterion[] } {
  const earned = new Map<string, number>();
  const out = criteria.map((c) => {
    let score = 0;
    const reasons: string[] = [];
    for (const k of c.checks ?? []) {
      const v = verdicts.get(k.id);
      const blocked = !!k.dependsOn && !(earned.get(k.dependsOn) ?? 0);
      const got = blocked || !v || v.verdict === "not_met" ? 0 : v.verdict === "met" ? k.marks : k.marks / 2;
      earned.set(k.id, got);
      score += got;
      if (v?.reason) reasons.push(v.reason);
    }
    return { name: c.name, score: cents(Math.min(c.maxScore, score)), maxScore: c.maxScore, ...(reasons.length ? { reason: reasons.join(" ").slice(0, 500) } : {}) };
  });
  return { score: cents(out.reduce((s, c) => s + c.score, 0)), criteria: out };
}
