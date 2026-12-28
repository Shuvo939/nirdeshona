/*
 * The days around today in Dhaka, as "2026-12-28". Pages are cached for a day or more, so they carry
 * the quotes of the coming days too and the browser picks today's (components/quotes/daily-*).
 */
const DAY = 86_400_000;

export const dhakaToday = (now = Date.now()) => new Date(now + 6 * 3_600_000).toISOString().slice(0, 10);

export const daysAround = (from: number, to: number, now = Date.now()) => Array.from({ length: to - from + 1 }, (_, i) => dhakaToday(now + (from + i) * DAY));

/** Today's entry of a list that may be a little old: the exact day, else the latest one before it, else the first. */
export function pickDay<T extends { day: string }>(list: T[], today: string): T | undefined {
  return list.find((x) => x.day === today) ?? [...list].sort((a, b) => b.day.localeCompare(a.day)).find((x) => x.day < today) ?? list[0];
}

/** Is a daily quote due on this run? Runs are three hours apart; `last` keeps a repeated run from sending twice. */
export function quoteDue(hour: number | null, now: Date, last: Date | null): boolean {
  if (hour === null) return false;
  const h = new Date(now.getTime() + 6 * 3_600_000).getUTCHours();
  return h >= hour && h < hour + 3 && (!last || now.getTime() - last.getTime() > DAY - 6 * 3_600_000);
}

/** The hours a run happens at (07 past, Asia/Dhaka) that make sense for a quote. */
export const QUOTE_HOURS = [6, 9, 12, 15, 18, 21] as const;
