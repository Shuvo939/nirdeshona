import type { SetPaper } from "./sets";

/*
 * A board paper's MCQ part in one piece, in its three sorts: a plain question, statements i to iii with the right ones to choose, and
 * questions on one stem. Marked by the key, on the server. Safe for the browser: a paper has neither answers nor reasons.
 */
export type McqTask = {
  q: string;
  options: string[];
  /** Statements i, ii, iii. */
  says?: string[];
  /** What this question and the ones after it with the same stem are about. */
  stem?: string;
};
export type McqSource = { id: string; title: string; level: 1 | 2 | 3; tasks: (McqTask & { a: number; why: string; unit: number })[] };
export type McqPaper = { tasks: McqTask[] };

export const mcqPaper = (s: McqSource): SetPaper => ({
  open: { id: s.id, title: s.title, level: s.level, marks: s.tasks.length, pieces: [], cues: [] },
  box: null,
  mcq: { tasks: s.tasks.map(({ q, options, says, stem }) => ({ q, options, ...(says ? { says } : {}), ...(stem ? { stem } : {}) })) },
});

/** The answers as the exam hall keeps them: one string, a letter for each question ("-" for none). */
export const packMcq = (picks: (number | null)[]) => (picks.every((p) => p === null) ? [] : [picks.map((p) => (p === null ? "-" : String.fromCharCode(97 + p))).join("")]);
export const unpackMcq = (given: string[], total: number): (number | null)[] => Array.from({ length: total }, (_, i) => ((x) => (x >= 0 && x < 4 ? x : null))((given[0] ?? "").charCodeAt(i) - 97));

export type McqResult = { tasks: { pick: number | null; a: number; right: boolean; why: string; unit: number }[]; right: number; total: number };
export function markMcq(s: McqSource, given: string[]): McqResult {
  const picks = unpackMcq(given, s.tasks.length);
  const tasks = s.tasks.map((t, i) => ({ pick: picks[i], a: t.a, right: picks[i] === t.a, why: t.why, unit: t.unit }));
  return { tasks, right: tasks.filter((t) => t.right).length, total: tasks.length };
}
