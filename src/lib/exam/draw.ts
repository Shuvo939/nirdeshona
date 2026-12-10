/** Random mode helpers (no database): drawing a fresh set of questions and the daily attempt limit. */

/**
 * The top-level questions of one attempt. With `count` below the pool size a random set is drawn;
 * the drawn set keeps the paper's order unless the exam shuffles questions anyway.
 */
export function drawQuestions<T>(pool: T[], count: number | null | undefined, shuffleOrder: boolean, rnd: () => number = Math.random): T[] {
  const n = count && count > 0 ? Math.min(count, pool.length) : pool.length;
  const idx = pool.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const picked = n < pool.length || shuffleOrder ? idx.slice(0, n) : idx;
  if (!shuffleOrder) picked.sort((a, b) => a - b);
  return picked.map((i) => pool[i]);
}

const DAY = 86_400_000;
const DHAKA = 6 * 3_600_000; // Bangladesh is UTC+6 all year

/** Midnight in Dhaka at the start of `now`'s day. */
export function dhakaDayStart(now: Date = new Date()): Date {
  return new Date(Math.floor((now.getTime() + DHAKA) / DAY) * DAY - DHAKA);
}

/** Attempts started today (Dhaka time) and whether another may start under `perDay` (null = no limit). */
export function dailyAllowance(startedAt: Date[], perDay: number | null | undefined, now: Date = new Date()) {
  const from = dhakaDayStart(now).getTime();
  const today = startedAt.filter((d) => d.getTime() >= from).length;
  const left = perDay && perDay > 0 ? Math.max(0, perDay - today) : null;
  return { today, left, allowed: left === null || left > 0 };
}

/** Total marks of a drawn paper, estimated from the pool's average (exact when every question has the same marks). */
export function drawnMarks(poolMarks: number, poolSize: number, count: number | null | undefined): number {
  if (!count || count >= poolSize || poolSize === 0) return poolMarks;
  return Math.round((poolMarks / poolSize) * count * 10) / 10;
}
