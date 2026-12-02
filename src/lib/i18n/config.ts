export const LOCALES = ["bn", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "bn";
export const LOCALE_COOKIE = "nd_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Pick the Bangla or English value of a bilingual row. */
export function pick<T extends Record<string, unknown>>(row: T, base: string, locale: Locale): string {
  const key = `${base}${locale === "bn" ? "Bn" : "En"}`;
  const other = `${base}${locale === "bn" ? "En" : "Bn"}`;
  return String(row[key] ?? row[other] ?? "");
}

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function formatNumber(n: number | string, locale: Locale): string {
  const s = String(n);
  return locale === "bn" ? s.replace(/\d/g, (d) => bnDigits[Number(d)]) : s;
}

export function formatDate(date: Date | string, locale: Locale, withTime = false): string {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(date));
}

/** "৫ মিনিট আগে" / "5 minutes ago"; older than a week falls back to the date. */
export function timeAgo(date: Date | string, locale: Locale, now: number = Date.now()): string {
  const diff = Math.round((new Date(date).getTime() - now) / 1000);
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(locale === "bn" ? "bn-BD" : "en", { numeric: "auto" });
  if (abs < 45) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 7 * 86400) return rtf.format(Math.round(diff / 86400), "day");
  return formatDate(date, locale);
}
