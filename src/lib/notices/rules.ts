/*
 * Notices and special days: pure helpers (no database), shared by the server, the strip and tests.
 * Days are Dhaka calendar days, "YYYY-MM-DD".
 */

export const NOTICE_KINDS = ["general", "exam", "result", "holiday", "urgent"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];
export const NOTICE_STATUSES = ["draft", "published", "archived"] as const;

export type DayRow = { id: string; month: number; day: number; year: number | null; hidden: boolean };

/** The special day for a Dhaka date: a one-year entry wins over an every-year one on the same date. */
export function specialDayOn<T extends DayRow>(days: T[], today: string): T | null {
  const [y, m, d] = today.split("-").map(Number);
  const hits = days.filter((x) => !x.hidden && x.month === m && x.day === d && (x.year === null || x.year === y));
  return hits.find((x) => x.year !== null) ?? hits[0] ?? null;
}

/** A notice runs as the top strip while it is published, marked as a banner and not past its last day. */
export function bannerShows(n: { status: string; banner: boolean; bannerUntil: string | null }, today: string): boolean {
  return n.status === "published" && n.banner && (!n.bannerUntil || n.bannerUntil >= today);
}

/** "Exam schedule 2026" + "2026-12-13" → "exam-schedule-2026-2026-12"; non-Latin titles fall back to "notice-2026-12". */
export function noticeSlug(title: string, day: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${base || "notice"}-${day.slice(0, 7)}`;
}

/** A site path ("/exams") or an http(s) link; nothing else (no javascript:, no protocol-relative). */
export function safeLink(v: string): boolean {
  return /^\/(?!\/)[^\s]*$/.test(v) || /^https?:\/\/[^\s]+$/i.test(v);
}

/** Days that can be valid in some year (29 February included). */
export function validMonthDay(month: number, day: number): boolean {
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return Number.isInteger(month) && Number.isInteger(day) && !!max && day >= 1 && day <= max;
}
