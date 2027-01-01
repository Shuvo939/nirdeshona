/*
 * What a learner chooses for the HSC ICT course: how lessons look, how practice behaves, the study goal, and the
 * lessons they bookmarked. One small row per learner (ict_prefs); guests keep the same thing in their browser.
 * Plain values only: this file is in the browser's bundle (the zod check of a saved row is prefs-schema.ts).
 */
export const MARK_TAGS = ["important", "hard", "again"] as const;
export type MarkTag = (typeof MARK_TAGS)[number];
export type Marks = Record<string, { tag: MarkTag; at: string }>;
export const MAX_MARKS = 200;

export type IctSettings = {
  /** Space between lines of lesson text. */
  spacing: "tight" | "normal" | "roomy";
  /** A warm page for long reading (light theme). */
  paper: "plain" | "warm";
  /** Moving diagrams and page effects. */
  motion: boolean;
  /** "revision" keeps only definitions, formulas, tables, key points and tips. */
  mode: "full" | "revision";
  /** Real board questions inside lessons. */
  board: boolean;
  /** Practice questions between the parts of a lesson. */
  practice: boolean;
  /** After a right answer, the next question comes by itself. */
  autoNext: boolean;
  /** A short buzz on right and wrong (phones). */
  vibrate: boolean;
  /** The day of the exam (YYYY-MM-DD) and the lessons planned for a day. */
  examDate: string | null;
  daily: number;
  /** Minutes a day for the course: what the day's list is fitted to (lib/course-kit/plan.ts). */
  minutes: number;
  /** The result of the level check, unit by unit; null: not taken. */
  level: { at: string; by: Record<string, [right: number, asked: number]> } | null;
  /** The exam year, in a course whose book differs by year (Kit.batches); null: not chosen. */
  batch: string | null;
  /** Own exams kept by name (lib/course-kit/own-exam.ts packOwn). */
  setups: Setup[];
};
export type Setup = { name: string; own: string };
export const MAX_SETUPS = 12;
export const MINUTES = [15, 30, 45, 60, 90] as const;
export const DEFAULTS: IctSettings = { spacing: "normal", paper: "plain", motion: true, mode: "full", board: true, practice: true, autoNext: false, vibrate: false, examDate: null, daily: 2, minutes: 30, level: null, batch: null, setups: [] };
export type IctPrefs = { settings: IctSettings; marks: Marks };

/** Whole days from `today` to `date` (both YYYY-MM-DD); negative when it has passed. */
export const daysLeft = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400_000);
/** Lessons a day that finish the rest three weeks before the exam (kept for revision), when there is that much time. */
export function pace(left: number, days: number): number {
  if (left <= 0) return 0;
  const study = days > 42 ? days - 21 : Math.max(1, days);
  return Math.max(1, Math.ceil(left / study));
}
