/*
 * Bangladesh's Bangla calendar (বঙ্গাব্দ), as revised in 2019: the year starts on 14 April;
 * বৈশাখ to আশ্বিন have 31 days, ফাল্গুন 29 (30 when that February has 29), the rest 30.
 * So 21 February is 8 ফাল্গুন, 26 March 12 চৈত্র and 16 December 1 পৌষ in every year.
 */

export const BN_MONTHS = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"] as const;
export const BN_MONTHS_EN = ["Boishakh", "Joishtho", "Asharh", "Shrabon", "Bhadro", "Ashwin", "Kartik", "Ogrohayon", "Poush", "Magh", "Falgun", "Choitro"] as const;
export const BN_SEASONS = ["গ্রীষ্ম", "বর্ষা", "শরৎ", "হেমন্ত", "শীত", "বসন্ত"] as const;
export const BN_SEASONS_EN = ["Summer", "Monsoon", "Autumn", "Late autumn", "Winter", "Spring"] as const;
export const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"] as const;

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const DAY = 86_400_000;
const utc = (y: number, m: number, d: number) => Date.UTC(y, m, d);

export type BanglaDate = { year: number; month: number; day: number; season: number; weekday: number };

/** Gregorian (year, month 0–11, day) → Bangla date. */
export function toBangla(y: number, m: number, d: number): BanglaDate {
  const t = utc(y, m, d);
  const startYear = t >= utc(y, 3, 14) ? y : y - 1;
  let offset = Math.round((t - utc(startYear, 3, 14)) / DAY);
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let month = 0;
  while (offset >= lengths[month]) offset -= lengths[month++];
  return { year: startYear - 593, month, day: offset + 1, season: Math.floor(month / 2), weekday: new Date(t).getUTCDay() };
}

/** Bangla date → Gregorian { year, month 0–11, day }. */
export function fromBangla(year: number, month: number, day: number): { year: number; month: number; day: number } {
  const startYear = year + 593;
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let offset = day - 1;
  for (let i = 0; i < month; i++) offset += lengths[i];
  const dt = new Date(utc(startYear, 3, 14) + offset * DAY);
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth(), day: dt.getUTCDate() };
}

export function monthLength(year: number, month: number): number {
  return [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(year + 594) ? 30 : 29, 30][month];
}
