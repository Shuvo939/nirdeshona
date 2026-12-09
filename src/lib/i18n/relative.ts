import { formatNumber, type Locale } from "./config";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/**
 * Social-feed time: "1m", "5h", "3d" up to a week, then "8 December", and "8 December 2025" for
 * another year (Bangla: "৫ মি", "৩ ঘ", "২ দিন", "৮ ডিসেম্বর"). Calendar parts use Dhaka time.
 */
export function feedTime(date: Date | string, locale: Locale, now: number): string {
  const t = new Date(date).getTime();
  const diff = Math.max(0, now - t);
  const n = (v: number) => formatNumber(v, locale);
  const bn = locale === "bn";
  if (diff < MIN) return bn ? "এইমাত্র" : "Just now";
  if (diff < HOUR) return bn ? `${n(Math.floor(diff / MIN))} মি` : `${Math.floor(diff / MIN)}m`;
  if (diff < DAY) return bn ? `${n(Math.floor(diff / HOUR))} ঘ` : `${Math.floor(diff / HOUR)}h`;
  if (diff < 8 * DAY) return bn ? `${n(Math.floor(diff / DAY))} দিন` : `${Math.floor(diff / DAY)}d`;
  const year = (d: number) => new Intl.DateTimeFormat("en", { timeZone: "Asia/Dhaka", year: "numeric" }).format(d);
  return new Intl.DateTimeFormat(bn ? "bn-BD" : "en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    ...(year(t) !== year(now) ? { year: "numeric" } : {}),
  }).format(t);
}
