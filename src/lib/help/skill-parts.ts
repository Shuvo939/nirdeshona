/*
 * What a study skill of Disha's needs to work inside the talk (pure): a few choices, never questions, answers or
 * results. The browser reads those live when the card is on screen (components/help/disha-skill.tsx).
 */
export type QuizPart = { kind: "quiz"; /** Subject and chapter, as shown. */ title: string; subjectId: string; chapterIds: string[]; count: number; /** Of the questions. */ locale: "bn" | "en"; /** How it went, once it is over. */ right?: number; of?: number };
export type RoutinePart = { kind: "routine"; /** Of the exam, when they said how long there is: YYYY-MM-DD. */ until?: string; /** Minutes a day. */ minutes?: number };
export type CoachPart = { kind: "coach" };
export type SkillPart = QuizPart | RoutinePart | CoachPart;

const ascii = (s: string) => s.normalize("NFC").toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const WORDS: Record<string, number> = { এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const num = (s: string) => WORDS[s] ?? Number(s);
const N = `(\\d+(?:\\.\\d+)?|${Object.keys(WORDS).join("|")})`;
const SPAN = new RegExp(`${N} ?(?:টা |টি )?(মাস|সপ্তাহ|দিন|months?|weeks?|days?)`.normalize("NFC"), "u");
const HOURS = new RegExp(`${N} ?(?:টা |টি )?(?:ঘণ্টা|ঘন্টা|hours?|hrs?|h\\b)`.normalize("NFC"), "u");

/** "৩ মাসে HSC-র রুটিন, দিনে ৪ ঘণ্টা": the exam date and the time a day, when they were said. `today`: YYYY-MM-DD. */
export function routineOf(message: string, today: string): RoutinePart {
  const t = ascii(message);
  const out: RoutinePart = { kind: "routine" };
  const span = SPAN.exec(t);
  // "দিনে ৪ ঘণ্টা" and "সপ্তাহে ৫ দিন" are how often, not how long there is.
  if (span && !/(?:সপ্তাহে|মাসে|a week|per week|দৈনিক|প্রতি) ?$/u.test(t.slice(0, span.index))) {
    const n = num(span[1]);
    const d = new Date(`${today}T00:00:00Z`);
    if (/^(?:মাস|month)/u.test(span[2])) d.setUTCMonth(d.getUTCMonth() + Math.round(n));
    else d.setUTCDate(d.getUTCDate() + Math.round(n * (/^(?:সপ্তাহ|week)/u.test(span[2]) ? 7 : 1)));
    const days = (d.getTime() - Date.parse(today)) / 86_400_000;
    if (days >= 1 && days <= 730) out.until = d.toISOString().slice(0, 10);
  }
  const h = HOURS.exec(t);
  if (h) {
    const m = Math.round(num(h[1]) * 60);
    if (m >= 30 && m <= 720) out.minutes = m;
  }
  return out;
}
