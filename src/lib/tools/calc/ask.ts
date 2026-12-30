import { ageBetween, parseYmd, type Ymd } from "../age";
import { BN_0_99, groupAmount, takaInWords, toBanglaDigits, toLatinDigits } from "../amount-words";
import { sqftOf, unitName, type LandUnit } from "../land";
import type { TaskId } from "../studios";
import { calc, CalcError, tidy, type Angle } from "./expr";
import { dps, emiOf, fixed } from "./money";

/*
 * A sum asked in plain words, in Bangla, English or Banglish: "৫০০-এর ১৫% কত?", "80 out of 120 koto percent",
 * "৫ লাখ টাকা ৯% সুদে ৫ বছরের কিস্তি". Rules only, on the device, no AI: the same words always give the same answer.
 */
export type Asked = {
  kind: "sum" | "percent" | "change" | "discount" | "vat" | "trade" | "loan" | "saving" | "interest" | "age" | "days" | "land" | "unit" | "average" | "words" | "share";
  /** What the answer is, where the question may not have said it. */
  label?: string;
  /** The answer as it is shown. */
  value: string;
  /** The bare number, to go on counting with. */
  raw: number | null;
  steps: string[];
  facts: [string, string][];
  /** The page where more of it can be set. */
  to?: TaskId;
};
type Lang = "bn" | "en";

const W = {
  bn: {
    of: "{b}-এর {a}%", paid: "দিতে হবে", saved: "কম লাগবে", base: "আসল দাম", vat: "ভ্যাট", with: "ভ্যাটসহ", up: "বেড়েছে", down: "কমেছে", profit: "লাভ", loss: "ক্ষতি", sell: "বিক্রির দাম", even: "লাভ-ক্ষতি নেই",
    emi: "মাসে কিস্তি", interest: "মোট সুদ", total: "সব মিলিয়ে", months: "{n} মাস", simple: "সরল", compound: "চক্রবৃদ্ধি (বছরে একবার)", put: "মোট জমা", age: "{y} বছর {m} মাস {d} দিন", days: "{n} দিন", allDays: "মোট দিন", weeks: "সপ্তাহ", sum: "যোগফল", count: "কয়টা সংখ্যা", each: "প্রত্যেকে পাবে", taka: "৳{n}", whole: "পুরোটা",
    left: "বাকি {n}",
  },
  en: {
    of: "{a}% of {b}", paid: "To pay", saved: "Saved", base: "Price before VAT", vat: "VAT", with: "With VAT", up: "more", down: "less", profit: "Profit", loss: "Loss", sell: "Selling price", even: "No profit, no loss",
    emi: "Each month", interest: "Interest in all", total: "In all", months: "{n} months", simple: "Simple", compound: "Compound (yearly)", put: "Put in", age: "{y} years {m} months {d} days", days: "{n} days", allDays: "Days in all", weeks: "Weeks", sum: "Sum", count: "How many", each: "Each gets", taka: "৳{n}", whole: "The whole",
    left: "{n} left over",
  },
} as const;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** 1234567.5 → "১২,৩৪,৫৬৭.৫": commas as in this country, no more decimals than say something. */
export function showNumber(v: number, lang: Lang, decimals = 10): string {
  const a = Math.abs(v);
  let s: string;
  if (a !== 0 && (a >= 1e15 || a < 1e-6)) s = String(Number(v.toPrecision(10))).replace(/e\+?(-?\d+)/, " × 10^$1");
  else {
    const d = Math.min(decimals, Math.max(0, 12 - Math.max(1, Math.ceil(Math.log10(a || 1)))));
    const [i, f] = a.toFixed(d).split(".");
    const last = i.slice(-3);
    const head = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    const frac = (f ?? "").replace(/0+$/, "");
    s = `${v < 0 ? "−" : ""}${head ? `${head},` : ""}${last}${frac ? `.${frac}` : ""}`;
  }
  return lang === "bn" ? toBanglaDigits(s) : s;
}

const SCALE: [RegExp, number][] = [
  [/^(?:কোটি|crores?|koti|kuti)$/, 1e7],
  [/^(?:লাখ|লক্ষ|lakhs?|lacs?|lak)$/, 1e5],
  [/^(?:হাজার|hazar|hajar|thousand)$/, 1e3],
  [/^(?:শত|শো|শ|hundred|sho)$/, 100],
  [/^(?:মিলিয়ন|million)$/, 1e6],
  [/^(?:বিলিয়ন|billion)$/, 1e9],
].map(([r, n]) => [new RegExp((r as RegExp).source.normalize("NFC")), n as number]);
const SCALES = "কোটি|crores?|koti|kuti|লাখ|লক্ষ|lakhs?|lacs?|lak|হাজার|hazar|hajar|thousand|শত|শো|শ|hundred|মিলিয়ন|million|বিলিয়ন|billion".normalize("NFC");
const WORD_NO = new Map(BN_0_99.map((w, i) => [w.normalize("NFC"), i]));
for (const [w, n] of [["ষোল", 16], ["পাচ", 5], ["ছয়", 6], ["সত্তুর", 70], ["পঁচিশ", 25]] as const) WORD_NO.set(w.normalize("NFC"), n);

const B = "(?<![\\p{L}\\p{M}\\d])";
const E = "(?![\\p{L}\\p{M}\\d])";
/** Digits, percent signs and amounts in one spelling: "সাড়ে তিন লাখ টাকার দশ শতাংশ" → "350000 টাকার 10%". */
export function tidyQuestion(src: string, land = false): string {
  let s = toLatinDigits(src.normalize("NFC")).toLowerCase().replace(/[\u200b-\u200d]/g, "").replace(/(\d),(?=\d)/g, "$1").replace(/[“”"'’‘]/g, "").replace(/\s+/g, " ").trim();
  // Number words, but "নয়" is mostly "not".
  s = s.replace(new RegExp(`${B}(\\p{L}[\\p{L}\\p{M}]*?)(শো|শত|শ)?${E}`, "gu"), (all, w: string, h?: string) => {
    const n = WORD_NO.get(w);
    if (n === undefined || (n === 9 && !h)) {
      const whole = WORD_NO.get(all);
      return whole === undefined || whole === 9 ? all : String(whole);
    }
    return h ? `${n} শ` : String(n);
  });
  s = s.replace(new RegExp(`${B}${"সাড়ে".normalize("NFC")}\\s*(\\d+)`, "gu"), (_, n: string) => String(+n + 0.5)).replace(new RegExp(`${B}${"দেড়".normalize("NFC")}(?=\\s*(?:শ|লাখ|লক্ষ|হাজার|কোটি))`, "gu"), "1.5 ").replace(new RegExp(`${B}${"আড়াই".normalize("NFC")}${E}`, "gu"), "2.5");
  s = s.replace(/(\d(?:\.\d+)?)k(?![a-z])/g, (_, n: string) => String(+n * 1000));
  const part = `\\d+(?:\\.\\d+)?\\s*(?:${SCALES})(?=[\\s\\d%-]|$|এর|র(?![\\p{L}]))`;
  s = s.replace(new RegExp(`(?:${part}\\s*)+(?:\\d+(?![\\d.%]|\\s*(?:%|${SCALES})))?`, "gu"), (all) => {
    let sum = 0;
    const rest = all.replace(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${SCALES})`, "gu"), (_, n: string, w: string) => ((sum += +n * SCALE.find(([r]) => r.test(w))![1]), " "));
    const tail = /\d+/.exec(rest);
    return `${tidy(sum + (tail ? +tail[0] : 0))}${/\s$/.test(all) ? " " : ""}`;
  });
  if (!land) s = s.replace(/\s*(?:শতাংশ|পার্সেন্ট|পারসেন্ট|পারছেন্ট|percentage|percent|per cent|pct|shotangsho|parcent)/g, "%");
  // "from 100 to 80 percent decrease": the percent is asked, 80 is not one.
  return s.replace(/(from \d+(?:\.\d+)? to \d+(?:\.\d+)?)\s*%\s*(?=increase|decrease|change|rise|fall|drop)/g, "$1 change % ");
}

const MONTHS = ["জানুয়ারি|january|jan", "ফেব্রুয়ারি|february|feb", "মার্চ|march|mar", "এপ্রিল|april|apr", "মে|may", "জুন|june|jun", "জুলাই|july|jul", "আগস্ট|august|aug", "সেপ্টেম্বর|september|sept?", "অক্টোবর|october|oct", "নভেম্বর|november|nov", "ডিসেম্বর|december|dec"].map((m) => new RegExp(`^(?:${m.normalize("NFC")})$`));
/** Every date in the words, day first as it is written here. */
export function datesIn(s: string): Ymd[] {
  const out: Ymd[] = [];
  const add = (y: number, m: number, d: number) => {
    const v = parseYmd(`${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    if (v) out.push(v);
  };
  for (const m of s.matchAll(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})|(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4})|(\d{1,2})(?:st|nd|rd|th|ই|শে|লা|রা|ঠা)?\s+([\p{L}\p{M}]+),?\s+(\d{4})/gu)) {
    if (m[1]) add(+m[1], +m[2], +m[3]);
    else if (m[4]) add(+m[6], +m[5], +m[4]);
    else {
      const at = MONTHS.findIndex((r) => r.test(m[8]));
      if (at >= 0) add(+m[9], at + 1, +m[7]);
    }
  }
  return out;
}

const LAND_WORDS: [LandUnit, string][] = [
  ["sqft", "বর্গ ?ফুট|স্কয়ার ?ফিট|sq\\.? ?ft|sqft|square feet|square foot"], ["sqm", "বর্গ ?মিটার|sq\\.? ?m|square met(?:re|er)s?"], ["sqyd", "বর্গ ?গজ|square yards?"],
  ["chhatak", "ছটাক|chhatak|chotak"], ["ojutangsho", "অযুতাংশ|ojutangsho"], ["decimal", "শতাংশ|শতক|decimals?|shotok|shotangsho"], ["katha", "কাঠা|kathas?|kata"], ["kora", "কড়া|kora"],
  ["ganda", "গণ্ডা|গন্ডা|gondas?|gandas?"], ["bigha", "বিঘা|bighas?"], ["kani", "কানি|kani"], ["acre", "একর|acres?|ekor"], ["hectare", "হেক্টর|hectares?"],
];
/** What a unit is of, and how much of the first one of its kind. Temperature is on its own. */
const UNITS: [string, string, number, string, string][] = [
  ["len", "কিলোমিটার|কিমি|kilomet(?:er|re)s?|km", 1000, "কিমি", "km"], ["len", "সেন্টিমিটার|সেমি|centimet(?:er|re)s?|cm", 0.01, "সেমি", "cm"], ["len", "মিলিমিটার|মিমি|millimet(?:er|re)s?|mm", 0.001, "মিমি", "mm"],
  ["len", "মাইল|miles?", 1609.344, "মাইল", "miles"], ["len", "মিটার|met(?:er|re)s?|m", 1, "মিটার", "m"], ["len", "ফুট|ফিট|feet|foot|ft", 0.3048, "ফুট", "ft"], ["len", "ইঞ্চি|inch(?:es)?|in", 0.0254, "ইঞ্চি", "in"], ["len", "গজ|yards?|yd", 0.9144, "গজ", "yd"], ["len", "হাত|haat", 0.4572, "হাত", "haat"],
  ["wt", "কিলোগ্রাম|কেজি|kilograms?|kgs?", 1, "কেজি", "kg"], ["wt", "মিলিগ্রাম|mg", 1e-6, "মিগ্রা", "mg"], ["wt", "গ্রাম|grams?|gm|g", 0.001, "গ্রাম", "g"], ["wt", "পাউন্ড|pounds?|lbs?", 0.45359237, "পাউন্ড", "lb"], ["wt", "আউন্স|ounces?|oz", 0.028349523125, "আউন্স", "oz"], ["wt", "মণ|মন|maunds?", 40, "মণ", "maund"], ["wt", "কুইন্টাল|quintals?", 100, "কুইন্টাল", "quintal"], ["wt", "টন|tons?|tonnes?", 1000, "টন", "t"], ["wt", "ভরি|vori|bhori", 0.0116638038, "ভরি", "bhori"], ["wt", "আনা|ana", 0.0116638038 / 16, "আনা", "ana"],
  ["vol", "মিলিলিটার|মিলি|ml", 0.001, "মিলি", "ml"], ["vol", "লিটার|lit(?:er|re)s?|l", 1, "লিটার", "l"], ["vol", "গ্যালন|gallons?", 3.785411784, "গ্যালন", "gallon"],
  ["data", "জিবি|gb", 1024, "জিবি", "GB"], ["data", "এমবি|mb", 1, "এমবি", "MB"], ["data", "কেবি|kb", 1 / 1024, "কেবি", "KB"], ["data", "টিবি|tb", 1048576, "টিবি", "TB"],
  ["time", "সেকেন্ড|seconds?|sec", 1, "সেকেন্ড", "s"], ["time", "মিনিট|minutes?|mins?", 60, "মিনিট", "min"], ["time", "ঘণ্টা|ঘন্টা|hours?|hrs?", 3600, "ঘণ্টা", "h"], ["time", "দিন|days?", 86400, "দিন", "days"], ["time", "সপ্তাহ|weeks?", 604800, "সপ্তাহ", "weeks"],
];
/** After a unit's name: nothing, or the ending of a Bangla word. */
const END = "(?=$|[\\s,?।=]|এ(?![\\p{L}])|এর|কে|তে|ে(?![\\p{L}])|র(?![\\p{L}]))";

function unitsOf(s: string, list: readonly (readonly [string, number])[]): { from: [number, number][]; to: number | null } {
  // The longest name first, so that "সেন্টিমিটার" is not read as "মিটার".
  const names = list.flatMap(([w, i]) => w.normalize("NFC").split(/\|(?![^(]*\))/).map((x) => [x, i] as const)).sort((a, b) => b[0].length - a[0].length);
  const from: [number, number][] = [];
  let to: number | null = null;
  const rest = s.replace(new RegExp(`(\\d+(?:\\.\\d+)?)?\\s*${"(?<![\\p{L}\\p{M}])"}(${names.map((n) => n[0]).join("|")})${END}`, "gu"), (_, n: string | undefined, w: string) => {
    const i = names.find(([x]) => new RegExp(`^(?:${x})$`, "u").test(w))![1];
    if (n) from.push([Number(n), i]);
    else if (w !== "in") to ??= i;
    return " ";
  });
  // Numbers without a unit: this is a sum, not a change of units.
  return /\d/.test(rest) ? { from: [], to: null } : { from, to };
}

const has = (s: string, w: string) => new RegExp(w.normalize("NFC"), "u").test(s);
const monthsIn = (s: string): number | null => {
  const y = /(\d+(?:\.\d+)?)\s*(?:বছর|বৎসর|years?|yrs?|bochor|bosor)/.exec(s);
  const m = /(\d+)\s*(?:মাস|months?|mas(?![a-z]))/.exec(s);
  return y || m ? Math.round((y ? +y[1] * 12 : 0) + (m ? +m[1] : 0)) : null;
};
/** The numbers that are money or plain, without percents, years and months. */
const amounts = (s: string) => [...s.replace(/\d+(?:\.\d+)?\s*(?:%|বছর|বৎসর|years?|yrs?|bochor|bosor|মাস|months?|mas(?![a-z]))/g, " ").matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

export type AskOptions = { lang: Lang; today: Ymd; angle?: Angle; ans?: number };

/** Null: not understood. Throws CalcError for a sum that can't be (divided by 0). */
export function ask(src: string, { lang, today, angle, ans }: AskOptions): Asked | null {
  const L = W[lang];
  const n = (v: number, d = 10) => showNumber(tidy(v), lang, d);
  const tk = (v: number) => fill(L.taka, { n: lang === "bn" ? groupAmount(v, "bn") : groupAmount(v, "en") });
  const made = (kind: Asked["kind"], value: string, raw: number | null, steps: string[] = [], facts: [string, string][] = [], to?: TaskId, label?: string): Asked => ({ kind, value, raw, steps, facts, to, label });
  if (!src.trim() || src.length > 300) return null;

  // ---- Dates and ages
  const plain = tidyQuestion(src, true);
  const dates = datesIn(plain);
  if (dates.length) {
    const birth = has(plain, "জন্ম|বয়স|born|birth|\\bage\\b|boyos|jonmo|how old");
    const [a, b] = dates.length > 1 ? dates : [dates[0], today];
    const [from, to] = Date.UTC(a.y, a.m, a.d) <= Date.UTC(b.y, b.m, b.d) ? [a, b] : [b, a];
    const x = ageBetween(from, to)!;
    const long = fill(L.age, { y: n(x.years), m: n(x.months), d: n(x.days) });
    return birth || dates.length === 1
      ? made("age", long, x.years, [], [[L.allDays, n(x.totalDays)]], "calc/age")
      : made("days", fill(L.days, { n: n(x.totalDays) }), x.totalDays, [], [[L.total, long], [L.weeks, n(Math.floor(x.totalDays / 7))]], "calc/age");
  }

  // ---- Land: only when a unit other than "শতাংশ" is named, since that word is also percent
  if (LAND_WORDS.some(([u, w]) => u !== "decimal" && has(plain, `(?<![\\p{L}\\p{M}])(?:${w})${END}`)) || /decimal|শতক|shotok/.test(plain)) {
    const u = unitsOf(plain, LAND_WORDS.map(([, w], i) => [w, i] as const));
    if (u.from.length) {
      const id = (i: number) => LAND_WORDS[i][0];
      const name = (i: number) => unitName(id(i), lang);
      const sqft = u.from.reduce((s, [v, i]) => s + v * sqftOf(id(i)), 0);
      const to = u.to ?? LAND_WORDS.findIndex(([x]) => x === (u.from.some(([, i]) => id(i) === "decimal") ? "katha" : "decimal"));
      const v = tidy(sqft / sqftOf(id(to)));
      const others: LandUnit[] = ["decimal", "katha", "bigha", "acre", "sqft"];
      return made("land", `${n(v, 4)} ${name(to)}`, v, [], others.filter((x) => x !== id(to)).map((x) => [unitName(x, lang), n(sqft / sqftOf(x), 4)]), "calc/land");
    }
  }

  // ---- Temperature and other units
  const deg = /(-?\d+(?:\.\d+)?)\s*(?:°|ডিগ্রি|degrees?)?\s*(c|f|সেলসিয়াস|ফারেনহাইট|celsius|fahrenheit)(?![\p{L}])/u.exec(plain.replace(/সেলসিয়াস/g, "celsius"));
  if (deg && (/°|ডিগ্রি|degree|celsius|fahrenheit|ফারেনহাইট/.test(plain) || /\b[cf]\b.*\b[cf]\b/.test(plain))) {
    const c = /^(?:c|celsius)/.test(deg[2]);
    const v = tidy(c ? (+deg[1] * 9) / 5 + 32 : ((+deg[1] - 32) * 5) / 9);
    return made("unit", `${n(v, 2)} °${c ? "F" : "C"}`, v, [c ? `${n(+deg[1])} × ${n(9)} ÷ ${n(5)} + ${n(32)} = ${n(v, 2)}` : `(${n(+deg[1])} − ${n(32)}) × ${n(5)} ÷ ${n(9)} = ${n(v, 2)}`]);
  }
  const money = has(plain, "সুদ|মুনাফা|কিস্তি|ঋণ|লোন|interest|loan|emi|dps|fdr|ডিপিএস|এফডিআর|shud|kisti|%");
  if (!money) {
    const u = unitsOf(plain, UNITS.map((x, i) => [x[1], i] as const));
    if (u.from.length && u.to !== null) {
      const to = UNITS[u.to];
      if (u.from.every(([, i]) => UNITS[i][0] === to[0])) {
        const v = tidy(u.from.reduce((s, [x, i]) => s + x * UNITS[i][2], 0) / to[2]);
        return made("unit", `${n(v, 4)} ${lang === "bn" ? to[3] : to[4]}`, v, u.from.map(([x, i]) => `${n(x)} ${lang === "bn" ? UNITS[i][3] : UNITS[i][4]} × ${n(UNITS[i][2] / to[2], 8)} = ${n((x * UNITS[i][2]) / to[2], 4)}`));
      }
    }
  }

  // ---- Everything with money or percent
  const s = tidyQuestion(src);
  const pct = /(-?\d+(?:\.\d+)?)\s*%/.exec(s);
  const p = pct ? Number(pct[1]) : null;
  const am = amounts(s);
  const months = monthsIn(s);

  if (p !== null && am.length && months) {
    const [a] = am;
    const span: [string, string] = [fill(L.months, { n: n(months) }), `${n(p)}%`];
    if (has(s, "dps|ডিপিএস|মাসে.*জম|every month|per month|monthly sav")) {
      const x = dps(a, p, months);
      return made("saving", tk(x.total), tidy(x.total), [], [span, [L.put, tk(x.put)], [L.interest, tk(x.interest)]], "calc/loan", L.total);
    }
    if (has(s, "কিস্তি|emi|লোন|loan|ঋণ|install?ment|kisti")) {
      const e = emiOf(a, p, months);
      const i = p / 1200;
      return made("loan", tk(e), tidy(Math.round(e * 100) / 100), [`${n(a)} × ${n(i, 6)} ÷ (1 − (1 + ${n(i, 6)})^−${n(months)}) = ${n(e, 2)}`], [span, [L.interest, tk(e * months - a)], [L.total, tk(e * months)]], "calc/loan", L.emi);
    }
    const [one, comp] = [fixed(a, p, months, 0), fixed(a, p, months, 1)];
    return made("interest", tk(one.interest), tidy(one.interest), [`${n(a)} × ${n(p)} ÷ ${n(100)} × ${n(months / 12, 2)} = ${n(one.interest, 2)}`], [[`${L.simple}, ${L.total}`, tk(one.total)], [`${L.compound}, ${L.total}`, tk(comp.total)]], "calc/loan", `${L.interest} (${L.simple})`);
  }
  if (p !== null && am.length === 1 && has(s, "ছাড়|discount|\\boff\\b|chhar|char(?![a-z])|কমিশন")) {
    const off = (am[0] * p) / 100;
    return made("discount", tk(am[0] - off), tidy(am[0] - off), [`${n(am[0])} × ${n(p)} ÷ ${n(100)} = ${n(off)}`, `${n(am[0])} − ${n(off)} = ${n(am[0] - off)}`], [[L.saved, tk(off)]], "calc/percentage", L.paid);
  }
  if (am.length === 1 && has(s, "ভ্যাট|\\bvat\\b|ট্যাক্স|\\btax\\b")) {
    const r = p ?? 15;
    const inside = has(s, "ভ্যাট ?সহ|including|incl|vat ?soho") && has(s, "ছাড়া|বাদে|আসল|before|without|কত ভ্যাট|ভ্যাট কত");
    const base = inside ? am[0] / (1 + r / 100) : am[0];
    const vat = (base * r) / 100;
    return inside
      ? made("vat", tk(base), tidy(base), [`${n(am[0])} ÷ ${n(1 + r / 100)} = ${n(base, 2)}`], [[`${L.vat} ${n(r)}%`, tk(vat)]], "calc/percentage", L.base)
      : made("vat", tk(base + vat), tidy(base + vat), [`${n(base)} × ${n(r)} ÷ ${n(100)} = ${n(vat)}`, `${n(base)} + ${n(vat)} = ${n(base + vat)}`], [[`${L.vat} ${n(r)}%`, tk(vat)]], "calc/percentage", L.with);
  }
  if (has(s, "লাভ|ক্ষতি|লোকসান|profit|loss|\\bla[bv]h?\\b|khoti|lokshan|কিনে|কিনলাম|bought|kine")) {
    if (p !== null && am.length === 1) {
      const lose = has(s, "ক্ষতি|লোকসান|loss|khoti");
      const v = am[0] * (1 + (lose ? -p : p) / 100);
      return made("trade", tk(v), tidy(v), [`${n(am[0])} × ${n(100 + (lose ? -p : p))} ÷ ${n(100)} = ${n(v)}`], [], "calc/profit", L.sell);
    }
    if (p === null && am.length === 2) {
      const [buy, sell] = am;
      const d = sell - buy;
      return made("trade", d ? `${tk(Math.abs(d))} ${d > 0 ? L.profit : L.loss}` : L.even, tidy(d), [`${n(sell)} − ${n(buy)} = ${n(d)}`, ...(buy ? [`${n(Math.abs(d))} ÷ ${n(buy)} × ${n(100)} = ${n((Math.abs(d) / buy) * 100, 2)}%`] : [])], buy ? [[d >= 0 ? L.profit : L.loss, `${n((Math.abs(d) / buy) * 100, 2)}%`]] : [], "calc/profit");
    }
  }
  const asksPct = /(?:কত|koto|what|how many|which)\s*%|% *(?:কত|koto)?\s*\??$/.test(s) && p === null;
  if (am.length === 2 && p === null && (asksPct || /%/.test(s) || has(s, "থেকে.*(?:বাড়|বেড়|কম|হল|হয়)|from .* to .*(?:increase|decrease|change|rise|fall)"))) {
    const [a, b] = am;
    if (has(s, "থেকে|theke|from .* to |increase|decrease|বাড়|বেড়|কমে")) {
      if (!a) throw new CalcError("zero");
      const c = ((b - a) / Math.abs(a)) * 100;
      return made("change", `${n(Math.abs(c), 2)}% ${c >= 0 ? L.up : L.down}`, tidy(c), [`${n(b)} − ${n(a)} = ${n(b - a)}`, `${n(b - a)} ÷ ${n(a)} × ${n(100)} = ${n(c, 2)}%`], [], "calc/percentage");
    }
    // Which one is the whole: "৫০-এর মধ্যে ৪০", "৫০-এ ৪০", "40 out of 50", "৪০, ৫০-এর কত %".
    const first = new RegExp(`${a}\\s*-?\\s*(?:টা|টি|নম্বর|টাকা)?\\s*(?:এর|র|er|এ|তে|ে)(?![\\p{L}])\\s*(?:মধ্যে|ভেতর|ভিতর|moddhe)?`, "u").test(s) && !/ of /.test(s) && !new RegExp(`${b}\\s*-?\\s*(?:টা|টি|নম্বর|টাকা)?\\s*(?:এর|র|er)(?![\\p{L}])`, "u").test(s);
    const [part, whole] = first ? [b, a] : [a, b];
    if (!whole) throw new CalcError("zero");
    const v = (part / whole) * 100;
    return made("percent", `${n(v, 4)}%`, tidy(v), [`${n(part)} ÷ ${n(whole)} × ${n(100)} = ${n(v, 4)}%`], [], "calc/percentage");
  }
  if (p !== null && am.length === 1) {
    const [a] = am;
    if (has(s, "পুরো|সম্পূর্ণ|মোট কত|whole|what is the total|100%") && p) {
      const v = (a / p) * 100;
      return made("percent", n(v), tidy(v), [`${n(a)} ÷ ${n(p)} × ${n(100)} = ${n(v)}`], [], "calc/percentage", L.whole);
    }
    const [more, less] = [has(s, "বাড়|বেড়|যোগ|বেশি|increase|more|plus|bar[ae]"), has(s, "কমে|কমা|কমল|কম(?![\\p{L}])|বাদ|বিয়োগ|decrease|less|minus|kom")];
    const x = (a * p) / 100;
    if (more || less) {
      const v = more ? a + x : a - x;
      return made("percent", n(v), tidy(v), [`${n(a)} × ${n(p)} ÷ ${n(100)} = ${n(x)}`, `${n(a)} ${more ? "+" : "−"} ${n(x)} = ${n(v)}`], [], "calc/percentage");
    }
    if (/(?:এর|র(?![\p{L}])|er\b|\bof\b|টাকায়|থেকে|এ(?![\p{L}])|তে(?![\p{L}]))/u.test(s)) return made("percent", n(x), tidy(x), [`${n(a)} × ${n(p)} ÷ ${n(100)} = ${n(x)}`], [], "calc/percentage");
  }

  // ---- Lists, shares, words, powers
  const nums = [...s.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  if (nums.length > 1 && has(s, "গড়|average|\\bavg\\b|\\bmean\\b|\\bgor\\b")) {
    const sum = nums.reduce((a, b) => a + b, 0);
    return made("average", n(sum / nums.length), tidy(sum / nums.length), [`${nums.map((v) => n(v)).join(" + ")} = ${n(sum)}`, `${n(sum)} ÷ ${n(nums.length)} = ${n(sum / nums.length)}`], [[L.sum, n(sum)], [L.count, n(nums.length)]]);
  }
  if (nums.length === 1 && has(s, "কথায়|in words|kothay|বানান")) return made("words", takaInWords(nums[0], lang), nums[0], [], [], "calc/taka-in-words");
  if (nums.length === 2 && has(s, "জনে|জনের মধ্যে|জনকে|among|between|people|persons?|jone") && has(s, "ভাগ|split|divide|share|bhag|vag|পাবে|দিলে")) {
    const [a, b] = /জনে|জনকে|জনের/.test(s) && new RegExp(`^\\D*${nums[0]}\\s*জন`).test(s) ? [nums[1], nums[0]] : nums;
    if (!b) throw new CalcError("zero");
    return made("share", n(a / b, 2), tidy(a / b), [`${n(a)} ÷ ${n(b)} = ${n(a / b, 2)}`], [], undefined, L.each);
  }

  // ---- A sum said in words, or just written
  let e = ` ${s.replace(/%(?=\s*(?:কত|koto))/g, "")} `
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:এর|র|er|of)?\s*(?:বর্গমূল|borgomul|square root)/g, " √($1) ")
    .replace(/(?:square root of|root of|sqrt of)\s*(\d+(?:\.\d+)?)/g, " √($1) ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:এর|র|er)?\s*(?:ঘনমূল|cube root)/g, " ∛($1) ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:এর|র|er)?\s*(?:বর্গ|squared|square)(?![\p{L}])/gu, " ($1)^2 ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:এর|র|er)?\s*(?:ঘন|cubed|cube)(?![\p{L}])/gu, " ($1)^3 ")
    // "৮০ থেকে ১৫ বিয়োগ", "৫০০ আর ৩০০ যোগ", "১২ আর ৫ গুণ", "১০০-কে ৪ দিয়ে ভাগ"
    .replace(/(\d+(?:\.\d+)?)\s*(?:থেকে|theke|হতে)\s*(\d+(?:\.\d+)?)\s*(?:বিয়োগ|বাদ|গেলে|কমালে|biyog|bad)[\p{L}\p{M}]*/gu, " $1 - $2 ")
    .replace(/subtract\s+(\d+(?:\.\d+)?)\s+from\s+(\d+(?:\.\d+)?)/g, " $2 - $1 ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:কে|ke)?\s*(\d+(?:\.\d+)?)\s*(?:দিয়ে|diye)\s*(ভাগ|গুণ|গুন|bhag|vag|gun)[\p{L}\p{M}]*/gu, (_, a, b, o: string) => ` ${a} ${/ভ|bh|v/.test(o) ? "/" : "*"} ${b} `)
    .replace(/(\d+(?:\.\d+)?)\s*(?:আর|ও|এবং|and|ar|সাথে|এর সাথে)\s*(\d+(?:\.\d+)?)\s*(যোগ|বিয়োগ|গুণ|গুন|ভাগ|jog|biyog|gun|bhag)[\p{L}\p{M}]*/gu, (_, a, b, o: string) => ` ${a} ${/^(?:যোগ|jog)/.test(o) ? "+" : /^(?:বি|bi)/.test(o) ? "-" : /^(?:গ|g)/.test(o) ? "*" : "/"} ${b} `);
  e = e
    .replace(/(?:divided by|over|ভাগ|bhag|\bvag\b)/g, " / ")
    .replace(/(?:multiplied by|times|গুণ|গুন|\bgun\b|\binto\b)/g, " * ")
    .replace(/(?:plus|যোগ|\bjog\b)/g, " + ")
    .replace(/(?:minus|বিয়োগ|\bbiyog\b)/g, " - ")
    .replace(/(?:what is|whats|how much is|calculate|equals?|করলে|করে|করো|কর(?![\p{L}\p{M}])|দিলে|কত হবে|কত হয়|কতো|কত|সমান|হয়|হবে|হলে|koto|hoy|hobe|টাকা|taka|\btk\b|bdt|=|\?|।)/gu, " ")
    .replace(/(?<=\d)\s*-\s*(?=\s*$)/, " ");
  if (/[\p{Script=Bengali}]/u.test(e.replace(/[০-৯]/g, ""))) return null;
  if (!/\d|π|pi|ans/.test(e)) return null;
  const x = calc(e, { angle, ans }, (v) => n(v));
  // A number alone is no question.
  if (x.steps.length === 1 && /^\s*-?[\d.\s]+$/.test(e)) return null;
  return made("sum", n(x.value), x.value, x.steps.length > 2 ? x.steps : [], []);
}
