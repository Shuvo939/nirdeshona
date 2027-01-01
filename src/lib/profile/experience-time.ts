import { dateText } from "@/lib/i18n/config";

/** Pure helpers for profile experience (safe in the browser). */
export const EXPERIENCE_KINDS = ["job", "tutoring", "volunteer", "internship", "leadership", "other"] as const;
export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number];
export const EXPERIENCE_MAX = 20;

/** Whole months from "YYYY-MM" to "YYYY-MM" (or now), counting both ends like profile sites do. */
export function monthsBetween(start: string, end: string | null, now = new Date()): number {
  const [y1, m1] = start.split("-").map(Number);
  const [y2, m2] = end ? end.split("-").map(Number) : [now.getUTCFullYear(), now.getUTCMonth() + 1];
  if (!y1 || !m1 || !y2 || !m2) return 0;
  return Math.max(1, (y2 - y1) * 12 + (m2 - m1) + 1);
}

/** "May 2025 – Present · 1 yr 8 mo" in the reader's language. */
export function periodLabel(start: string, end: string | null, locale: string, L: { present: string; years: string; months: string }, now = new Date()): string {
  const tag = locale === "en" ? "en-GB" : "bn-BD";
  const fmt = (ym: string) => {
    const [y, m] = ym.split("-").map(Number);
    return y && m ? dateText(Date.UTC(y, m - 1, 1), locale === "en" ? "en" : "bn", { day: false, month: "short", zone: "utc" }) : ym;
  };
  const total = monthsBetween(start, end, now);
  const num = (n: number) => n.toLocaleString(tag);
  const y = Math.floor(total / 12);
  const m = total % 12;
  const length = [y ? L.years.replace("{n}", num(y)) : "", m ? L.months.replace("{n}", num(m)) : ""].filter(Boolean).join(" ");
  return `${fmt(start)} – ${end ? fmt(end) : L.present}${length ? ` · ${length}` : ""}`;
}
