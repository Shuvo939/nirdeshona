import { formatNumber, type Locale } from "@/lib/i18n/config";

/*
 * Chat times in Dhaka time: "রাত ২:২৫" (bn-BD would print a Latin AM/PM), "14:25" in English.
 */

const dhaka = (iso: string, o: Intl.DateTimeFormatOptions, locale = "en-GB") => new Intl.DateTimeFormat(locale, { timeZone: "Asia/Dhaka", ...o }).format(new Date(iso));

export const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));

export function clock(iso: string, locale: Locale) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  if (locale !== "bn") return `${String(h).padStart(2, "0")}:${m}`;
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${formatNumber(`${h % 12 || 12}:${m}`, locale)}`;
}

const loc = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-GB");

/** Separator above a day's messages. */
export function dayLabel(iso: string, locale: Locale, L: { today: string; yesterday: string }, now = Date.now()) {
  const k = dayKey(iso);
  if (k === dayKey(new Date(now).toISOString())) return L.today;
  if (k === dayKey(new Date(now - 86_400_000).toISOString())) return L.yesterday;
  return dhaka(iso, { day: "numeric", month: "long", year: "numeric" }, loc(locale));
}

/** List time: clock today, weekday this week, else a short date. */
export function shortTime(iso: string, locale: Locale, now = Date.now()) {
  const k = dayKey(iso);
  if (k === dayKey(new Date(now).toISOString())) return clock(iso, locale);
  if (now - new Date(iso).getTime() < 6 * 86_400_000) return dhaka(iso, { weekday: "short" }, loc(locale));
  return dhaka(iso, { day: "numeric", month: "short" }, loc(locale));
}
