import { BN_MONTHS, BN_MONTHS_EN, fromBangla, monthLength, toBangla } from "../bangla-date";

/*
 * Three calendars side by side (pure). A day is a number: days since 1 January 1970, so nothing depends on a
 * time zone. Hijri months begin with the moon seen in Bangladesh, usually a day after Saudi Arabia's printed
 * calendar; the person can move it a day when a sighting says otherwise.
 */
export type System = "en" | "bn" | "hi";
export type Date3 = { y: number; m: number; d: number };
const DAY = 86_400_000;
export const dayOf = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / DAY);
export const gregorian = (n: number): Date3 => {
  const t = new Date(n * DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
};
export const weekday = (n: number) => (((n + 4) % 7) + 7) % 7;
export const ymdOf = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
export function dayFrom(ymd: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const n = dayOf(+m[1], +m[2] - 1, +m[3]);
  return ymdOf(n) === ymd ? n : null;
}

export const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const EN_MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
export const HI_MONTHS = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi as-Sani", "Jumada al-Ula", "Jumada as-Saniyah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Zilqad", "Zilhajj"];
export const HI_MONTHS_BN = ["মহররম", "সফর", "রবিউল আউয়াল", "রবিউস সানি", "জমাদিউল আউয়াল", "জমাদিউস সানি", "রজব", "শাবান", "রমজান", "শাওয়াল", "জিলকদ", "জিলহজ"];
export const monthsOf = (s: System, bn: boolean): readonly string[] => (s === "en" ? (bn ? EN_MONTHS_BN : EN_MONTHS) : s === "bn" ? (bn ? BN_MONTHS : BN_MONTHS_EN) : bn ? HI_MONTHS_BN : HI_MONTHS);
export const YEARS: Record<System, readonly [number, number]> = { en: [1900, 2076], bn: [1307, 1483], hi: [1318, 1500] };

/** Bangladesh begins a month about a day after Umm al-Qura, the calendar printed in Saudi Arabia. */
export const MOON = -1;
export const MOONS = [-2, -1, 0] as const;
let fmt: Intl.DateTimeFormat | null = null;
export function hijri(n: number, moon: number = MOON): Date3 {
  fmt ??= new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
  const p = Object.fromEntries(fmt.formatToParts((n + moon) * DAY).map((x) => [x.type, parseInt(x.value, 10)]));
  return { y: p.year, m: p.month - 1, d: p.day };
}
/** The first day of a Hijri month. */
export function hijriStart(y: number, m: number, moon: number = MOON): number {
  let n = Math.round(-492_148 + (y - 1) * 354.36707 + m * 29.5306) - moon;
  for (let i = 0; i < 6; i++) {
    const h = hijri(n, moon);
    const off = (y - h.y) * 12 + (m - h.m);
    if (off === 0) return n - h.d + 1;
    n += Math.round(off * 29.53) + (off > 0 ? 1 : -1);
  }
  return n;
}

export type Month = { system: System; y: number; m: number };
export const startOf = ({ system, y, m }: Month, moon: number = MOON): number => {
  if (system === "en") return dayOf(y, m, 1);
  if (system === "hi") return hijriStart(y, m, moon);
  const g = fromBangla(y, m, 1);
  return dayOf(g.year, g.month, g.day);
};
export const step = (k: Month, by: number): Month => {
  const all = k.y * 12 + k.m + by;
  return { ...k, y: Math.floor(all / 12), m: ((all % 12) + 12) % 12 };
};
export const lengthOf = (k: Month, moon: number = MOON): number => (k.system === "bn" ? monthLength(k.y, k.m) : startOf(step(k, 1), moon) - startOf(k, moon));
export const dateIn = (system: System, n: number, moon: number = MOON): Date3 => {
  if (system === "hi") return hijri(n, moon);
  const g = gregorian(n);
  if (system === "en") return g;
  const b = toBangla(g.y, g.m, g.d);
  return { y: b.year, m: b.month, d: b.day };
};
export const monthOf = (system: System, n: number, moon: number = MOON): Month => {
  const { y, m } = dateIn(system, n, moon);
  return { system, y, m };
};

/* ---- the days people keep */
export type Kind = /** A general holiday. */ "off" | /** A holiday by executive order. */ "order" | /** In three hill districts only. */ "hills" | /** Kept, but offices are open. */ "day";
export type Special = { n: number; bn: string; en: string; kind: Kind; /** Moves with the moon. */ moon?: boolean; /** Not announced yet: worked out from the calendar. */ guess?: boolean };

/** The government's list, Ministry of Public Administration, gazette of 5 November 2026. */
export const LIST = { year: 2027, on: "2026-11-05", days: 29 } as const;
const LISTED: [string, string, string, Kind, boolean?][] = [
  ["01-24", "শবে বরাত", "Shab-e-Barat", "order", true],
  ["02-21", "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস", "Shaheed Day and International Mother Language Day", "off"],
  ["03-05", "জুমাতুল বিদা", "Jumatul Bida", "off", true],
  ["03-07", "শবে কদর", "Shab-e-Qadr", "order", true],
  ["03-08", "ঈদুল ফিতরের ছুটি", "Eid-ul-Fitr holiday", "order", true],
  ["03-09", "ঈদুল ফিতরের ছুটি", "Eid-ul-Fitr holiday", "order", true],
  ["03-10", "ঈদুল ফিতর", "Eid-ul-Fitr", "off", true],
  ["03-11", "ঈদুল ফিতরের ছুটি", "Eid-ul-Fitr holiday", "order", true],
  ["03-12", "ঈদুল ফিতরের ছুটি", "Eid-ul-Fitr holiday", "order", true],
  ["03-26", "স্বাধীনতা ও জাতীয় দিবস", "Independence and National Day", "off"],
  ["04-13", "চৈত্রসংক্রান্তি (রাঙামাটি, খাগড়াছড়ি ও বান্দরবানে ছুটি)", "Chaitra Sankranti (holiday in Rangamati, Khagrachhari and Bandarban)", "hills"],
  ["04-14", "পয়লা বৈশাখ, বাংলা নববর্ষ", "Pohela Boishakh, Bangla New Year", "order"],
  ["05-01", "মে দিবস", "May Day", "off"],
  ["05-15", "ঈদুল আজহার ছুটি", "Eid-ul-Azha holiday", "order", true],
  ["05-16", "ঈদুল আজহার ছুটি", "Eid-ul-Azha holiday", "order", true],
  ["05-17", "ঈদুল আজহা", "Eid-ul-Azha", "off", true],
  ["05-18", "ঈদুল আজহার ছুটি", "Eid-ul-Azha holiday", "order", true],
  ["05-19", "ঈদুল আজহার ছুটি", "Eid-ul-Azha holiday", "order", true],
  ["05-20", "ঈদুল আজহার ছুটি", "Eid-ul-Azha holiday", "order", true],
  ["05-20", "বুদ্ধপূর্ণিমা", "Buddha Purnima", "off", true],
  ["06-16", "আশুরা", "Ashura", "order", true],
  ["08-05", "জুলাই গণ-অভ্যুত্থান দিবস", "July Mass Uprising Day", "off"],
  ["08-15", "ঈদে মিলাদুন্নবী (সা.)", "Eid-e-Miladunnabi", "off", true],
  ["08-25", "জন্মাষ্টমী", "Janmashtami", "off"],
  ["10-09", "দুর্গাপূজা, মহানবমী", "Durga Puja, Navami", "order"],
  ["10-10", "দুর্গাপূজা, বিজয়া দশমী", "Durga Puja, Bijoya Dashami", "off"],
  ["11-07", "জাতীয় বিপ্লব ও সংহতি দিবস", "National Revolution and Solidarity Day", "off"],
  ["12-16", "বিজয় দিবস", "Victory Day", "off"],
  ["12-25", "যিশুখ্রিষ্টের জন্মদিন (বড়দিন)", "Christmas Day", "off"],
];
/** The same date every year, whatever the year's list says. */
const FIXED = ["02-21", "03-26", "04-14", "05-01", "12-16", "12-25"];
/** Kept every year with offices open. */
const KEPT: [string, string, string][] = [
  ["01-01", "ইংরেজি নববর্ষ", "New Year's Day"],
  ["03-08", "আন্তর্জাতিক নারী দিবস", "International Women's Day"],
  ["10-05", "বিশ্ব শিক্ষক দিবস", "World Teachers' Day"],
  ["12-14", "শহীদ বুদ্ধিজীবী দিবস", "Martyred Intellectuals Day"],
];
/** Hijri month and day: what the moon will bring in a year without a list. */
const MOONED: [number, number, string, string][] = [
  [0, 10, "আশুরা", "Ashura"], [2, 12, "ঈদে মিলাদুন্নবী (সা.)", "Eid-e-Miladunnabi"], [7, 15, "শবে বরাত", "Shab-e-Barat"], [8, 27, "শবে কদর", "Shab-e-Qadr"], [9, 1, "ঈদুল ফিতর", "Eid-ul-Fitr"], [11, 10, "ঈদুল আজহা", "Eid-ul-Azha"],
];
const FAST = { bn: "রমজান শুরু", en: "Ramadan begins" };

export function specials(year: number, moon: number = MOON): Special[] {
  const at = (md: string) => dayOf(year, +md.slice(0, 2) - 1, +md.slice(3));
  const out: Special[] = KEPT.map(([md, bn, en]) => ({ n: at(md), bn, en, kind: "day" as const }));
  const listed = year === LIST.year;
  for (const [md, bn, en, kind, m] of LISTED) if (listed || FIXED.includes(md)) out.push({ n: at(md), bn, en, kind, ...(m ? { moon: true } : {}) });
  const [first, last] = [hijri(dayOf(year, 0, 1), moon).y, hijri(dayOf(year, 11, 31), moon).y];
  for (let y = first; y <= last; y++) {
    const put = (m: number, d: number, bn: string, en: string, kind: Kind) => {
      const n = hijriStart(y, m, moon) + d - 1;
      if (gregorian(n).y === year) out.push({ n, bn, en, kind, moon: true, guess: true });
    };
    put(8, 1, FAST.bn, FAST.en, "day");
    if (!listed) for (const [m, d, bn, en] of MOONED) put(m, d, bn, en, "off");
  }
  return out.sort((a, b) => a.n - b.n);
}

/** For the phone's own calendar. */
export function ics(list: { n: number; title: string; yearly?: boolean }[], name: string): string {
  const day = (n: number) => ymdOf(n).replace(/-/g, "");
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
  /** Lines of at most 75 bytes, a letter never cut in two. */
  const fold = (line: string) => {
    let out = "";
    let size = 0;
    for (const c of line) {
      const b = new TextEncoder().encode(c).length;
      if (size + b > 73) {
        out += "\r\n ";
        size = 1;
      }
      out += c;
      size += b;
    }
    return out;
  };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nirdeshona//Calendar//EN", `X-WR-CALNAME:${text(name)}`, ...list.flatMap((x, i) => ["BEGIN:VEVENT", `UID:${day(x.n)}-${i}@nirdeshona.com`, `DTSTAMP:${day(x.n)}T000000Z`, `DTSTART;VALUE=DATE:${day(x.n)}`, `DTEND;VALUE=DATE:${day(x.n + 1)}`, ...(x.yearly ? ["RRULE:FREQ=YEARLY"] : []), `SUMMARY:${text(x.title)}`, "TRANSP:TRANSPARENT", "END:VEVENT"]), "END:VCALENDAR", ""].map(fold).join("\r\n");
}

/** The ones who keep a note on a date: every year when asked, 29 February on the 28th where there is none. */
export type Note = { id: string; n: number; text: string; yearly?: boolean };
export function noteIn(x: Note, year: number): number | null {
  const g = gregorian(x.n);
  if (!x.yearly) return g.y === year ? x.n : null;
  if (year < g.y) return null;
  const n = dayOf(year, g.m, g.d);
  return gregorian(n).m === g.m ? n : n - 1;
}

/** Days off in a row: Fridays, Saturdays and holidays, three or more. */
export function runs(list: Special[], year: number, least = 3): { from: number; days: number; names: Special[] }[] {
  const off = new Map<number, Special[]>();
  for (const x of list) if (x.kind === "off" || x.kind === "order") off.set(x.n, [...(off.get(x.n) ?? []), x]);
  const out: { from: number; days: number; names: Special[] }[] = [];
  const [first, last] = [dayOf(year, 0, 1), dayOf(year, 11, 31)];
  for (let n = first; n <= last; n++) {
    const from = n;
    const names: Special[] = [];
    while (n <= last && (weekday(n) >= 5 || off.has(n))) names.push(...(off.get(n++) ?? []));
    if (n - from >= least && names.length) out.push({ from, days: n - from, names });
  }
  return out;
}
