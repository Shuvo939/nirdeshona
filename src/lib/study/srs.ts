/*
 * Spaced repetition, Leitner style (pure; tested). Boxes 1–6: a right answer moves a card up one
 * box and schedules it further out; a wrong one sends it back to box 1, due again in 10 minutes.
 * Box 6 counts as mastered.
 */

export const MAX_BOX = 6;
/** Days until the next review after a right answer, by the box the card moves to. */
export const INTERVAL_DAYS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16, 6: 35 };
export const RETRY_MINUTES = 10;
export const DAILY_GOAL = 20;

const DAY = 86_400_000;
const DHAKA = 6 * 3600_000;

export function nextBox(box: number, correct: boolean): number {
  return correct ? Math.min(MAX_BOX, Math.max(1, box) + 1) : 1;
}

export function nextDue(box: number, correct: boolean, now = Date.now()): Date {
  return new Date(correct ? now + INTERVAL_DAYS[box] * DAY : now + RETRY_MINUTES * 60_000);
}

/** Calendar day in Bangladesh time, "2026-12-09". */
export function dhakaDay(t: number | Date): string {
  return new Date((typeof t === "number" ? t : t.getTime()) + DHAKA).toISOString().slice(0, 10);
}

/**
 * Days in a row with at least one review, ending today or yesterday (a streak survives until the
 * day is over). `days` are Dhaka dates, any order, duplicates allowed.
 */
export function streak(days: string[], now = Date.now()): number {
  const set = new Set(days);
  let d = now;
  if (!set.has(dhakaDay(d))) d -= DAY;
  let n = 0;
  while (set.has(dhakaDay(d))) {
    n++;
    d -= DAY;
  }
  return n;
}

/** A stable pick for the day: the same index for everyone on one Dhaka date. */
export function dailyIndex(count: number, now = Date.now()): number {
  if (count <= 0) return -1;
  const key = dhakaDay(now);
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h % count;
}
