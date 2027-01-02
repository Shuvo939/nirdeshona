import { z } from "zod";

/*
 * What "own practice" is made of: the limits, the choices and the check of what the browser sends.
 * Shared by the builder, the APIs and the saved sets (no database, no secrets).
 */

/** Rule-graded types: the answer is known at once. */
export const CUSTOM_TYPES = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric"] as const;
/** Written ones, only when asked for: AI marks them, for credits. */
export const WRITTEN_TYPES = ["creative", "written"] as const;
export const CUSTOM_SOURCES = ["all", "unseen", "mistakes", "saved", "board"] as const;
export const CUSTOM_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const COUNT_MIN = 3;
export const COUNT_MAX = 100;
/** A per-question pace (seconds) or a total time (minutes). */
export const PACE_MIN = 10;
export const PACE_MAX = 600;
export const TOTAL_MAX = 240;
export const WRITTEN_MAX = 7;
/** Minutes a written question adds to a timed paper. */
export const WRITTEN_MINUTES = 20;

export type CustomSource = (typeof CUSTOM_SOURCES)[number];

const uuid = z.uuid();
export const PracticeSetup = z.object({
  /** exam: answers at the end, kept in results. learn: each answer checked at once, nothing kept. */
  mode: z.enum(["exam", "learn"]).default("exam"),
  levelId: uuid.nullable().default(null),
  subjectIds: z.array(uuid).max(40).default([]),
  chapterIds: z.array(uuid).max(100).default([]),
  types: z.array(z.enum(CUSTOM_TYPES)).max(CUSTOM_TYPES.length).default([]),
  difficulties: z.array(z.enum(CUSTOM_DIFFICULTIES)).max(3).default([]),
  source: z.enum(CUSTOM_SOURCES).default("all"),
  /** Exactly these of the member's saved questions. */
  questionIds: z.array(uuid).max(COUNT_MAX).optional(),
  count: z.number().int().min(0).max(COUNT_MAX),
  written: z.number().int().min(0).max(WRITTEN_MAX).default(0),
  // 0 = no timer (a wide limit is still set: the server clock decides).
  secondsPerQuestion: z.number().int().refine((n) => n === 0 || (n >= PACE_MIN && n <= PACE_MAX)).default(0),
  totalMinutes: z.number().int().min(1).max(TOTAL_MAX).nullable().default(null),
  shuffleOptions: z.boolean().default(true),
});
export type PracticeSetup = z.output<typeof PracticeSetup>;

/** A request: a setup and the language of the questions. Something must be asked. */
export const PracticeRequest = PracticeSetup.extend({
  locale: z.enum(["bn", "en"]),
  /** More like this question (learning mode): the nearest ones first, then the chosen chapter. */
  like: uuid.optional(),
}).refine((x) => x.count >= COUNT_MIN || x.written > 0 || !!x.questionIds?.length, { message: "count" });
export type PracticeRequest = z.output<typeof PracticeRequest>;

/** Minutes of a timed or untimed paper. */
export function paperMinutes(o: { asked: number; written: number; secondsPerQuestion: number; totalMinutes: number | null }): number {
  if (o.totalMinutes) return Math.min(TOTAL_MAX, Math.max(1, o.totalMinutes));
  const long = o.written * WRITTEN_MINUTES;
  if (o.secondsPerQuestion > 0) return Math.min(TOTAL_MAX, Math.max(1, Math.ceil((o.asked * o.secondsPerQuestion) / 60) + long));
  return Math.min(TOTAL_MAX, Math.max(30, o.asked * 3 + long * 2));
}
