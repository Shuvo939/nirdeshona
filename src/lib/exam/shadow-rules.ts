/*
 * Comparing two ways of marking, and when a model's marks are changed too often (pure).
 */

/** The same answer is always in or always out, whatever tries come later. */
export function inShadow(answerId: string, percent: number): boolean {
  let h = 2166136261;
  for (let i = 0; i < answerId.length; i++) h = Math.imul(h ^ answerId.charCodeAt(i), 16777619);
  return (h >>> 0) % 100 < percent;
}

export type ShadowPair = {
  answerId: string;
  questionId: string;
  stem: string;
  subject: string | null;
  oldScore: number;
  /** Null: the reply was unusable twice, a teacher would have marked it. */
  newScore: number | null;
  maxScore: number;
  unsure: boolean;
  problem: string | null;
  /** A teacher's mark for it, when one looked. */
  teacher: number | null;
};

const CLOSE = 0.5;
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const share = (v: boolean[]) => (v.length ? v.filter(Boolean).length / v.length : null);

export function compareShadows(rows: readonly ShadowPair[]) {
  const both = rows.filter((r): r is ShadowPair & { newScore: number } => r.newScore !== null);
  const judged = both.filter((r): r is ShadowPair & { newScore: number; teacher: number } => r.teacher !== null);
  return {
    answers: rows.length,
    usable: share(rows.map((r) => r.newScore !== null)),
    unsure: share(both.map((r) => r.unsure)),
    close: share(both.map((r) => Math.abs(r.newScore - r.oldScore) <= CLOSE)),
    /** Above 0: checks give more than the old way. */
    bias: mean(both.map((r) => r.newScore - r.oldScore)),
    /** Of the answers a teacher marked too: which way came closer. */
    teachers: judged.length,
    oldNear: share(judged.map((r) => Math.abs(r.oldScore - r.teacher) <= CLOSE)),
    newNear: share(judged.map((r) => Math.abs(r.newScore - r.teacher) <= CLOSE)),
    /** The ones to read first. */
    apart: both.filter((r) => Math.abs(r.newScore - r.oldScore) > CLOSE).sort((a, b) => Math.abs(b.newScore - b.oldScore) - Math.abs(a.newScore - a.oldScore)),
  };
}

export type ModelMarks = { provider: string; model: string; promptVersion: string; marked: number; reviewed: number; /** By more than half a mark. */ changed: number; bias: number | null };

/** Fewer reviews than this say nothing about a model. */
export const REVIEWS_MIN = 20;

export const changedOften = (m: Pick<ModelMarks, "reviewed" | "changed">, percent: number) => percent > 0 && m.reviewed >= REVIEWS_MIN && (m.changed / m.reviewed) * 100 > percent;
