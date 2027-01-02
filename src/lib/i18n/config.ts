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

/*
 * Dates are put together here, not by Intl: browsers and the server carry different word lists ("জানুয়ারি" in one, "জানুয়ারী" in the other),
 * and a page drawn with one and woken up with the other is thrown away and drawn again.
 */
const MONTHS = {
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const SHORT_MONTHS = {
  bn: ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};
const WEEKDAYS = {
  bn: ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};
/** Dhaka is six hours ahead all year. */
const DHAKA = 6 * 3_600_000;

/** What of a date is said. `zone`: "utc" for a bare calendar day kept as midnight UTC. */
export type DateSay = { weekday?: boolean; day?: boolean; month?: "long" | "short"; year?: boolean; zone?: "dhaka" | "utc" };
/** "শনিবার, ২ জানুয়ারি, ২০২৭" / "Saturday 2 January 2027", or the parts of it that are asked for. */
export function dateText(date: Date | string | number, locale: Locale, { weekday = false, day = true, month = "long", year = true, zone = "dhaka" }: DateSay = {}): string {
  const at = new Date(date).getTime();
  if (Number.isNaN(at)) throw new RangeError("Invalid time value");
  const d = new Date(at + (zone === "utc" ? 0 : DHAKA));
  const name = (month === "short" ? SHORT_MONTHS : MONTHS)[locale][d.getUTCMonth()];
  const dayMonth = day ? `${formatNumber(d.getUTCDate(), locale)} ${name}` : name;
  const y = formatNumber(d.getUTCFullYear(), locale);
  const week = WEEKDAYS[locale][d.getUTCDay()];
  if (locale === "bn") return `${weekday ? `${week}, ` : ""}${dayMonth}${year ? `${day ? "," : ""} ${y}` : ""}`;
  return `${weekday ? `${week} ` : ""}${dayMonth}${year ? ` ${y}` : ""}`;
}

/** The clock in Dhaka: "রাত ১১:৫৩" / "23:53". */
export function clockText(date: Date | string | number, locale: Locale): string {
  const d = new Date(new Date(date).getTime() + DHAKA);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  if (locale !== "bn") return `${String(h).padStart(2, "0")}:${m}`;
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${formatNumber(`${h % 12 || 12}:${m}`, locale)}`;
}

export function formatDate(date: Date | string, locale: Locale, withTime = false): string {
  return withTime ? `${dateText(date, locale)}, ${clockText(date, locale)}` : dateText(date, locale);
}

/** "শনিবার" / "Saturday"; short: "শনি" / "Sat". Of the date as it is in UTC unless asked for Dhaka. */
export function weekdayText(date: Date | string | number, locale: Locale, { short = false, zone = "utc" }: { short?: boolean; zone?: "dhaka" | "utc" } = {}): string {
  const name = WEEKDAYS[locale][new Date(new Date(date).getTime() + (zone === "utc" ? 0 : DHAKA)).getUTCDay()];
  return !short ? name : locale === "bn" ? name.replace(/বার$/, "") : name.slice(0, 3);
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
