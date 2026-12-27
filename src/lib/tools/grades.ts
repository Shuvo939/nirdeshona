/*
 * Grade maths for the free tools. Pure functions, shared by the pages and the tests.
 *
 * SSC / HSC (Bangladesh education boards): letter grades from marks out of 100; GPA is the
 * average of the compulsory subjects' grade points, plus the optional (4th) subject's points
 * above 2.00, capped at 5.00. A fail (F) in any compulsory subject means no GPA (fail).
 *
 * University: the UGC uniform grading system (4.00 scale); CGPA is the credit-weighted average.
 */

export type Band = { min: number; letter: string; point: number };

export const BOARD_BANDS: Band[] = [
  { min: 80, letter: "A+", point: 5 },
  { min: 70, letter: "A", point: 4 },
  { min: 60, letter: "A-", point: 3.5 },
  { min: 50, letter: "B", point: 3 },
  { min: 40, letter: "C", point: 2 },
  { min: 33, letter: "D", point: 1 },
  { min: 0, letter: "F", point: 0 },
];

export const UGC_BANDS: Band[] = [
  { min: 80, letter: "A+", point: 4 },
  { min: 75, letter: "A", point: 3.75 },
  { min: 70, letter: "A-", point: 3.5 },
  { min: 65, letter: "B+", point: 3.25 },
  { min: 60, letter: "B", point: 3 },
  { min: 55, letter: "B-", point: 2.75 },
  { min: 50, letter: "C+", point: 2.5 },
  { min: 45, letter: "C", point: 2.25 },
  { min: 40, letter: "D", point: 2 },
  { min: 0, letter: "F", point: 0 },
];

/** The band for a mark out of 100 (marks are clamped to 0–100). */
export function bandOf(mark: number, bands: Band[]): Band {
  const m = Math.max(0, Math.min(100, mark));
  return bands.find((b) => m >= b.min) ?? bands[bands.length - 1];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type BoardSubject = { point: number };
export type BoardResult = { gpa: number; passed: boolean; withoutOptional: number; letter: string };

/** Letter for a GPA (5.00 scale) as printed on board results. */
export function gpaLetter(gpa: number): string {
  if (gpa >= 5) return "A+";
  if (gpa >= 4) return "A";
  if (gpa >= 3.5) return "A-";
  if (gpa >= 3) return "B";
  if (gpa >= 2) return "C";
  if (gpa >= 1) return "D";
  return "F";
}

/** SSC / HSC GPA. `optional` is the 4th subject (its points above 2 are added). */
export function boardGpa(compulsory: BoardSubject[], optional?: BoardSubject | null): BoardResult | null {
  if (compulsory.length === 0) return null;
  const passed = compulsory.every((s) => s.point >= 1);
  const sum = compulsory.reduce((t, s) => t + s.point, 0);
  const bonus = optional ? Math.max(0, optional.point - 2) : 0;
  const withoutOptional = passed ? round2(sum / compulsory.length) : 0;
  // Boards round to two decimals: 28 points over 6 subjects is printed as 4.67 (Dhaka board, HSC 2025
  // re-scrutiny list: 169 results of 4.67 and none of 4.66). Points are halves, so multiply first.
  const gpa = passed ? Math.min(5, Math.round(((sum + bonus) * 100) / compulsory.length) / 100) : 0;
  return { gpa, passed, withoutOptional, letter: passed ? gpaLetter(gpa) : "F" };
}

export type Course = { credit: number; point: number };

/** Credit-weighted GPA / CGPA on the 4.00 scale. Courses with no credit are ignored. */
export function cgpa(courses: Course[]): { cgpa: number; credits: number } | null {
  const valid = courses.filter((c) => c.credit > 0 && Number.isFinite(c.point));
  const credits = valid.reduce((t, c) => t + c.credit, 0);
  if (credits === 0) return null;
  const points = valid.reduce((t, c) => t + c.credit * c.point, 0);
  return { cgpa: round2(points / credits), credits: round2(credits) };
}

/** Joins earlier semesters' CGPA with this semester's. */
export function combineCgpa(before: { cgpa: number; credits: number } | null, now: { cgpa: number; credits: number } | null) {
  return cgpa([...(before ? [{ credit: before.credits, point: before.cgpa }] : []), ...(now ? [{ credit: now.credits, point: now.cgpa }] : [])]);
}

/* ---------------------------------------------------------------- text counting */

const BN = /[ঀ-৿]/;

/** Words, characters, sentences and paragraphs; Bangla-aware (। ends a sentence). */
export function countText(text: string) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0;
  // Grapheme clusters, so a Bangla conjunct with its vowel sign counts as one letter as readers see it.
  const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("bn", { granularity: "grapheme" }) : null;
  const characters = seg ? [...seg.segment(text)].length : [...text].length;
  const noSpaces = seg ? [...seg.segment(text.replace(/\s+/g, ""))].length : [...text.replace(/\s+/g, "")].length;
  const sentences = trimmed ? trimmed.split(/[.!?।॥]+(?:\s|$)/u).filter((s) => s.trim()).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  // ~200 words a minute in English, ~150 in Bangla.
  const perMinute = BN.test(text) ? 150 : 200;
  return { words, characters, noSpaces, sentences, paragraphs, readingMinutes: words ? Math.max(1, Math.round(words / perMinute)) : 0 };
}

/* ---------------------------------------------------------------- planning */

/** Marks still needed to reach the next band (null at the top band or for a bad mark). */
export function marksToNext(mark: number, bands: Band[] = BOARD_BANDS): { letter: string; need: number } | null {
  if (!Number.isFinite(mark) || mark < 0 || mark > 100) return null;
  const i = bands.findIndex((b) => mark >= b.min);
  if (i <= 0) return null;
  const next = bands[i - 1];
  return { letter: next.letter, need: Math.ceil(next.min - mark) };
}

/** GPA needed over the remaining credits to finish at `target`; null when inputs are unusable. */
export function requiredGpa(current: { cgpa: number; credits: number }, target: number, remainingCredits: number): { gpa: number; possible: boolean } | null {
  if (!(remainingCredits > 0) || current.credits < 0 || target < 0 || target > 4) return null;
  const gpa = (target * (current.credits + remainingCredits) - current.cgpa * current.credits) / remainingCredits;
  return { gpa: Math.max(0, Math.round(gpa * 100) / 100), possible: gpa <= 4 + 1e-9 };
}
