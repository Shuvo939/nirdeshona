import { clockText, dateText, type Locale } from "@/lib/i18n/config";

/*
 * Chat times in Dhaka time: "রাত ২:২৫" (bn-BD would print a Latin AM/PM), "14:25" in English.
 */

const dhaka = (iso: string, o: Intl.DateTimeFormatOptions, locale = "en-GB") => new Intl.DateTimeFormat(locale, { timeZone: "Asia/Dhaka", ...o }).format(new Date(iso));

export const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));

export const clock = (iso: string, locale: Locale) => clockText(iso, locale);

const loc = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-GB");

/** Separator above a day's messages. */
export function dayLabel(iso: string, locale: Locale, L: { today: string; yesterday: string }, now = Date.now()) {
  const k = dayKey(iso);
  if (k === dayKey(new Date(now).toISOString())) return L.today;
  if (k === dayKey(new Date(now - 86_400_000).toISOString())) return L.yesterday;
  return dateText(iso, locale);
}

/** List time: clock today, weekday this week, else a short date. */
export function shortTime(iso: string, locale: Locale, now = Date.now()) {
  const k = dayKey(iso);
  if (k === dayKey(new Date(now).toISOString())) return clock(iso, locale);
  if (now - new Date(iso).getTime() < 6 * 86_400_000) return dhaka(iso, { weekday: "short" }, loc(locale));
  return dateText(iso, locale, { month: "short", year: false });
}
