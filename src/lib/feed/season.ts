/*
 * What the day asks for: subjects that fit this date or hour are lifted in every list that uses priorities.
 * Keys are the plain topic words quotes carry ("homeland", "parents"); other sections map their own. Pure.
 */

type Lift = Record<string, number>;
const WORDS = { homeland: 2.2, freedom: 1.8, courage: 1.3 };

/** "MM-DD" → what is lifted. */
const DAYS: Record<string, Lift> = {
  "01-01": { hope: 1.7, change: 1.7, time: 1.5, dream: 1.5 },
  "02-13": { love: 1.6, nature: 1.5 },
  "02-14": { love: 2 },
  "02-20": { language: 2.5, homeland: 1.5 },
  "02-21": { language: 3, homeland: 1.7 },
  "03-08": { women: 2.8, equality: 1.8 },
  "03-25": WORDS,
  "03-26": WORDS,
  "04-14": { hope: 1.6, nature: 1.6, change: 1.4 },
  "04-23": { books: 2.4, literature: 1.5 },
  "05-01": { work: 2, equality: 1.6, justice: 1.6 },
  "06-05": { nature: 2.4 },
  "09-08": { learning: 2.2, books: 1.8, knowledge: 1.8 },
  "10-05": { learning: 2.4, knowledge: 1.8 },
  "12-14": WORDS,
  "12-15": WORDS,
  "12-16": WORDS,
  "12-31": { time: 1.8, hope: 1.5, change: 1.5 },
};

/** The nth Sunday of a month (both counted from 1). */
const SUNDAYS: { month: number; nth: number; lift: Lift }[] = [
  { month: 5, nth: 2, lift: { parents: 3 } },
  { month: 6, nth: 3, lift: { parents: 3 } },
  { month: 8, nth: 1, lift: { friendship: 3 } },
];

/** Months in which many sit big exams. */
const EXAMS = [2, 3, 4, 6, 7, 8];
const HARD_WORK: Lift = { success: 1.15, work: 1.15, patience: 1.15, courage: 1.1 };
const MORNING: Lift = { hope: 1.25, inspiration: 1.25, courage: 1.2, dream: 1.2, work: 1.15, success: 1.15 };
const NIGHT: Lift = { love: 1.2, sorrow: 1.2, self: 1.15, peace: 1.15 };

const dhaka = (now: number) => new Date(now + 6 * 3_600_000);
/** Today in Bangladesh as "MM-DD". */
export const monthDay = (now: number) => dhaka(now).toISOString().slice(5, 10);

export function seasonOf(now: number): Lift {
  const d = dhaka(now);
  const out: Lift = {};
  const add = (l: Lift) => {
    for (const [k, v] of Object.entries(l)) out[k] = Math.max(out[k] ?? 1, v);
  };
  if (EXAMS.includes(d.getUTCMonth() + 1)) add(HARD_WORK);
  const h = d.getUTCHours();
  if (h >= 5 && h < 10) add(MORNING);
  if (h >= 21 || h < 3) add(NIGHT);
  add(DAYS[monthDay(now)] ?? {});
  for (const s of SUNDAYS) if (d.getUTCMonth() + 1 === s.month && d.getUTCDay() === 0 && Math.ceil(d.getUTCDate() / 7) === s.nth) add(s.lift);
  return out;
}

/** The strongest lift among a thing's topics; 1 when the day has nothing to say about it. */
export const timeFit = (topics: readonly string[], season: Lift) => Math.max(1, ...topics.map((t) => season[t] ?? 1));
