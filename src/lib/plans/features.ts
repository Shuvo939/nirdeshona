/*
 * The features plans can limit. `free` is the limit when no plan row says otherwise
 * (null = unlimited, 0 = not included). `live` features are enforced today and shown to users;
 * the rest are declared for the premium steps (18, 19) so plans can be prepared ahead.
 */

export type Period = "day" | "month" | "total";

export type FeatureDef = { period: Period; free: number | null; live: boolean; bn: string; en: string };

export const FEATURES = {
  "exam.custom": { period: "day", free: 30, live: true, bn: "নিজের কুইজ বানানো", en: "Build-your-own quizzes" },
  "ai.tutor": { period: "day", free: 5, live: true, bn: "দিশাকে পড়ার প্রশ্ন", en: "Study questions to Disha" },
  "ai.pdf": { period: "day", free: 5, live: true, bn: "PDF সহকারীর প্রশ্ন", en: "PDF assistant questions" },
  "ai.summary": { period: "month", free: 10, live: true, bn: "নোটের সারাংশ", en: "Note summaries" },
  "ai.questions": { period: "month", free: 0, live: false, bn: "প্রশ্ন তৈরি", en: "Question generator" },
  "ai.quizmaker": { period: "month", free: 10, live: true, bn: "নোট থেকে কুইজ", en: "Quizzes from your notes" },
  "ai.coach": { period: "month", free: 4, live: true, bn: "এআই কোচের পরামর্শ", en: "AI coach advice" },
  "ai.writing": { period: "month", free: 10, live: true, bn: "লিখিত উত্তর যাচাই", en: "Written-answer checking" },
  // Any limit other than 0 opens every Pro course and every Pro lesson (one course can also be granted alone).
  "courses.pro": { period: "total", free: 0, live: true, bn: "সব প্রো কোর্স", en: "All Pro courses" },
  // Any limit other than 0 ("off") makes the plan ad-free.
  "ads.free": { period: "total", free: 0, live: true, bn: "বিজ্ঞাপনমুক্ত", en: "Ad-free" },
} satisfies Record<string, FeatureDef>;

export type Feature = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as Feature[];
export const isFeature = (k: string): k is Feature => k in FEATURES;

const DHAKA_MS = 6 * 3600_000;

/** The counter bucket for now: "2026-12-09" (day, Dhaka time), "2026-12" (month) or "all". */
export function periodKey(period: Period, now = Date.now()): string {
  if (period === "total") return "all";
  const d = new Date(now + DHAKA_MS).toISOString();
  return period === "day" ? d.slice(0, 10) : d.slice(0, 7);
}
