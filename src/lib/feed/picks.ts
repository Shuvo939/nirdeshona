import { subjectOfStuck } from "@/lib/help/chat-signals";

import { weakSpots, type Result } from "./activity-rules";

/*
 * One order for exams and courses everywhere a member's own list is shown (home, /exams, the
 * community feed): what they haven't done and where they are weak first, then the subjects they
 * chose and read about, then what others take. Pure.
 */

export type ExamLike = { exam: { id: string; locale: string }; subjectSlug: string | null; attempts: number };
export type PickContext = {
  results: Result[];
  /** Where they told Disha they are stuck (studyOf). */
  stuck?: string[];
  /** Subjects chosen in their setup. */
  chosen?: string[];
  /** Interest per subject slug (any scale). */
  interest?: Record<string, number>;
  /** Exams already taken. */
  taken?: Set<string>;
  locale: string;
  /** A stable 0..1 for an id, for a little change between visits. */
  unit?: (id: string) => number;
};

const plain = (s: string) => s.replace(/\d+$/, "");

export function examScorer(c: PickContext): (e: ExamLike) => number {
  const weak = weakSpots(c.results);
  const stuck = new Set((c.stuck ?? []).map(subjectOfStuck));
  const top = Math.max(1, ...Object.values(c.interest ?? {}));
  return (e) => {
    const s = e.subjectSlug;
    return (
      (s && weak.subjects.has(s) ? 1.5 : s && stuck.has(plain(s)) ? 1 : 0) +
      (s && c.chosen?.includes(s) ? 0.7 : 0) +
      (s ? (0.8 * Math.max(0, c.interest?.[plain(s)] ?? 0)) / top : 0) +
      0.25 * Math.log1p(e.attempts) +
      (e.exam.locale === c.locale ? 0.5 : 0) -
      (c.taken?.has(e.exam.id) ? 5 : 0) +
      (c.unit?.(e.exam.id) ?? 0)
    );
  };
}

/** Best first; equal ones keep their order. */
export function rankExams<E extends ExamLike>(list: E[], c: PickContext): E[] {
  const score = examScorer(c);
  return list
    .map((e, i) => ({ e, i, s: score(e) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.e);
}

/** The interests of a member as subject → score, from their feed topics ("sub:physics"). */
export const subjectInterest = (topics: Record<string, number> | undefined): Record<string, number> => Object.fromEntries(Object.entries(topics ?? {}).filter(([k, v]) => k.startsWith("sub:") && v > 0).map(([k, v]) => [k.slice(4), v]));

/** The weakest chapters, for "work on this now": enough answers, mostly wrong, the worst first. */
export function weakest(results: Result[], limit = 3): Result[] {
  return results
    .filter((r) => r.chapter && r.n >= 4 && r.pct < 0.6)
    .sort((a, b) => a.pct - b.pct || b.n - a.n)
    .slice(0, limit);
}
