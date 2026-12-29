import { convertLand, roundLand, type LandUnit } from "@/lib/tools/land";
import { ageBetween } from "@/lib/tools/age";

import { toAscii } from "./same";

/*
 * Units and ages worked out without AI (pure): "১ বিঘা কত শতক", "৫ ফুট ৭ ইঞ্চি কত সেমি", "আমার জন্ম ১২ মে ২০০১, বয়স কত?".
 * Money of other countries is not here: the rate changes every day.
 */
type Lang = "bn" | "en";
type Unit = { kind: "length" | "weight" | "volume" | "time" | "data" | "land" | "heat"; /** Of the kind's own base. */ n: number; bn: string; en: string; re: string; land?: LandUnit };
const U: Unit[] = [
  { kind: "length", n: 0.001, bn: "মিলিমিটার", en: "mm", re: "মিলিমিটার|মিমি|mm|millimet(?:er|re)s?" },
  { kind: "length", n: 0.01, bn: "সেন্টিমিটার", en: "cm", re: "সেন্টিমিটার|সেমি|সে\\.?মি\\.?|cm|centimet(?:er|re)s?" },
  { kind: "length", n: 1000, bn: "কিলোমিটার", en: "km", re: "কিলোমিটার|কিমি|কি\\.?মি\\.?|km|kilomet(?:er|re)s?" },
  { kind: "length", n: 0.0254, bn: "ইঞ্চি", en: "inches", re: "ইঞ্চি|inch(?:es)?|inchi" },
  { kind: "length", n: 0.3048, bn: "ফুট", en: "feet", re: "ফুট|ফিট|feet|foot|ft|fut" },
  { kind: "length", n: 0.9144, bn: "গজ", en: "yards", re: "গজ|yards?|goj" },
  { kind: "length", n: 1609.344, bn: "মাইল", en: "miles", re: "মাইল|miles?|mail" },
  { kind: "length", n: 1, bn: "মিটার", en: "metres", re: "মিটার|met(?:er|re)s?|m" },
  { kind: "weight", n: 0.001, bn: "মিলিগ্রাম", en: "mg", re: "মিলিগ্রাম|mg|milligrams?" },
  { kind: "weight", n: 1000, bn: "কেজি", en: "kg", re: "কিলোগ্রাম|কেজি|kg|kilograms?|kilos?|kgs" },
  { kind: "weight", n: 1, bn: "গ্রাম", en: "grams", re: "গ্রাম|grams?|gm|g" },
  { kind: "weight", n: 1_000_000, bn: "মেট্রিক টন", en: "tonnes", re: "মেট্রিক টন|টন|tonnes?|tons?" },
  { kind: "weight", n: 100_000, bn: "কুইন্টাল", en: "quintals", re: "কুইন্টাল|quintals?" },
  { kind: "weight", n: 37_324.2, bn: "মণ", en: "maunds", re: "মণ|মন|maunds?|mon" },
  { kind: "weight", n: 933.105, bn: "সের", en: "seers", re: "সের|seers?|ser" },
  { kind: "weight", n: 11.6638, bn: "ভরি", en: "bhori", re: "ভরি|bhori|vori" },
  { kind: "weight", n: 453.59237, bn: "পাউন্ড", en: "pounds", re: "পাউন্ড|pounds?|lbs?" },
  { kind: "volume", n: 0.001, bn: "মিলিলিটার", en: "ml", re: "মিলিলিটার|ml|millilit(?:er|re)s?" },
  { kind: "volume", n: 1, bn: "লিটার", en: "litres", re: "লিটার|lit(?:er|re)s?" },
  { kind: "time", n: 1, bn: "সেকেন্ড", en: "seconds", re: "সেকেন্ড|seconds?|secs?" },
  { kind: "time", n: 60, bn: "মিনিট", en: "minutes", re: "মিনিট|minutes?|mins?" },
  { kind: "time", n: 3600, bn: "ঘণ্টা", en: "hours", re: "ঘণ্টা|ঘন্টা|hours?|hrs?|ghonta" },
  { kind: "time", n: 86_400, bn: "দিন", en: "days", re: "দিন|days?|din" },
  { kind: "time", n: 604_800, bn: "সপ্তাহ", en: "weeks", re: "সপ্তাহ|weeks?|soptaho" },
  { kind: "data", n: 1 / 1024, bn: "কেবি", en: "KB", re: "কেবি|কিলোবাইট|kb|kilobytes?" },
  { kind: "data", n: 1, bn: "এমবি", en: "MB", re: "এমবি|মেগাবাইট|mb|megabytes?" },
  { kind: "data", n: 1024, bn: "জিবি", en: "GB", re: "জিবি|গিগাবাইট|gb|gigabytes?" },
  { kind: "data", n: 1_048_576, bn: "টিবি", en: "TB", re: "টিবি|টেরাবাইট|tb|terabytes?" },
  { kind: "heat", n: 1, bn: "সেলসিয়াস", en: "°C", re: "ডিগ্রি সেলসিয়াস|সেলসিয়াস|°c|celsius" },
  { kind: "heat", n: 2, bn: "ফারেনহাইট", en: "°F", re: "ডিগ্রি ফারেনহাইট|ফারেনহাইট|°f|fahrenheit" },
  { kind: "heat", n: 3, bn: "কেলভিন", en: "K", re: "কেলভিন|kelvin" },
  { kind: "land", n: 0, land: "decimal", bn: "শতক", en: "decimals", re: "শতাংশ জমি|শতক|ডেসিমেল|decimals?|shotok|shotangsho" },
  { kind: "land", n: 0, land: "katha", bn: "কাঠা", en: "katha", re: "কাঠা|katha" },
  { kind: "land", n: 0, land: "bigha", bn: "বিঘা", en: "bigha", re: "বিঘা|bigha" },
  { kind: "land", n: 0, land: "ganda", bn: "গণ্ডা", en: "ganda", re: "গণ্ডা|গন্ডা|ganda" },
  { kind: "land", n: 0, land: "acre", bn: "একর", en: "acres", re: "একর|acres?" },
  { kind: "land", n: 0, land: "hectare", bn: "হেক্টর", en: "hectares", re: "হেক্টর|hectares?" },
  { kind: "land", n: 0, land: "sqft", bn: "বর্গফুট", en: "square feet", re: "বর্গফুট|স্কয়ার ফিট|square f(?:oo|ee)t|sq\\.? ?ft|sqft" },
];
const nfc = (s: string) => s.normalize("NFC");
const NAMES = U.map((u) => ({ u, re: nfc(u.re) }));
const ANY = NAMES.map((n) => n.re).join("|");
const END = "(?:ের|এর|ে|তে|র)?(?![\\p{L}\\p{M}])";
const NUM = "(\\d+(?:\\.\\d+)?)";
const ASK = new RegExp(`^(?:${nfc("আমাকে বলো |বলো |convert |how many ")})?${NUM}\\s*(${ANY})${END}(?:\\s*(?:${nfc("ও|আর|এবং|and")})?\\s*${NUM}\\s*(${ANY})${END})?\\s*(?:=|${nfc("কে|সমান|মানে|হলে|is|equals?|in|into|to")})?\\s*(?:${nfc("কত|কতো|koto|how many|how much")})?\\s*(${ANY})${END}\\s*(?:${nfc("কত|কতো|koto|হয়|হবে|hoy|hobe|এ|এ নাও")})*\\s*[?।]*$`, "iu");
/** "how many feet in a mile" */
const HOW_MANY = new RegExp(`^how many (${ANY}) (?:are |is )?(?:there )?in (?:(an?|one)|${NUM}) ?(${ANY})\\s*\\??$`, "iu");
/** "৩৫০০ টাকার ১৫% কত" */
const PART = new RegExp(`^${NUM}\\s*(?:(${nfc("টাকার|টাকা এর|taka ?r")})|-?${nfc("এর|র|er")})\\s*${NUM}\\s*(?:%|${nfc("শতাংশ|পার্সেন্ট|percent")})\\s*(?:${nfc("কত|কতো|koto|হয়|হবে")}|\\s)*[?।]*$`, "iu");
const unit = (s: string | undefined) => (s ? (NAMES.find((n) => new RegExp(`^(?:${n.re})$`, "iu").test(s))?.u ?? null) : null);

const said = (v: number, lang: Lang) => (Math.abs(v) >= 1e9 || (v !== 0 && Math.abs(v) < 0.0001) ? null : v.toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: Math.abs(v) >= 100 ? 2 : 4 }));

const MONTHS = ["জানুয়ারি|january|jan", "ফেব্রুয়ারি|february|feb", "মার্চ|march|mar", "এপ্রিল|april|apr", "মে|may", "জুন|june|jun", "জুলাই|july|jul", "আগস্ট|august|aug", "সেপ্টেম্বর|september|sept|sep", "অক্টোবর|october|oct", "নভেম্বর|november|nov", "ডিসেম্বর|december|dec"].map(nfc);
function ageIn(t: string, lang: Lang, now: Date): string | null {
  if (!new RegExp(nfc("জন্ম|jonmo|\\bborn\\b|birth"), "iu").test(t) || !new RegExp(nfc("বয়স|boyos|\\bage\\b|how old"), "iu").test(t)) return null;
  const word = new RegExp(`(\\d{1,2})(?:ই|লা|রা|ঠা|শে|th|st|nd|rd)?\\s+(${MONTHS.join("|")}),?\\s+(\\d{4})`, "iu").exec(t);
  const plain = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(t);
  const [d, m, y] = word ? [Number(word[1]), MONTHS.findIndex((x) => new RegExp(`^(?:${x})$`, "iu").test(word[2]!)) + 1, Number(word[3])] : plain ? [Number(plain[1]), Number(plain[2]), Number(plain[3])] : [0, 0, 0];
  if (!d || m < 1 || m > 12 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  const dhaka = new Date(now.getTime() + 6 * 3_600_000);
  const a = ageBetween({ y, m, d }, { y: dhaka.getUTCFullYear(), m: dhaka.getUTCMonth() + 1, d: dhaka.getUTCDate() });
  if (!a || a.years > 130) return null;
  const n = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");
  return lang === "bn" ? `আজ বয়স **${n(a.years)} বছর ${n(a.months)} মাস ${n(a.days)} দিন**। চাকরির আবেদনের তারিখ ধরে হিসাব করতে [বয়স ক্যালকুলেটর](/bn/tools) খুলুন।` : `Today the age is **${n(a.years)} years, ${n(a.months)} months and ${n(a.days)} days**. To count to another date, open the [age calculator](/en/tools).`;
}

/** The answer in a line, or null when it isn't such a question. */
export function convertIn(message: string, lang: Lang, now = new Date()): string | null {
  const t = toAscii(nfc(message)).trim().replace(/(\d),(?=\d{2,3}(?:\D|$))/g, "$1");
  if (t.length > 120) return null;
  const age = ageIn(t, lang, now);
  if (age) return age;
  const part = PART.exec(t);
  if (part) {
    const v = said((Number(part[1]) * Number(part[3])) / 100, lang);
    return v && (lang === "bn" ? `${said(Number(part[1]), lang)}${part[2] ? " টাকা" : ""}র ${said(Number(part[3]), lang)}% = **${v}${part[2] ? " টাকা" : ""}**।`.replace(/([০-৯])র /u, "$1-এর ") : `${said(Number(part[3]), lang)}% of ${said(Number(part[1]), lang)} = **${v}**.`);
  }
  const h = HOW_MANY.exec(t);
  const a = h ? null : ASK.exec(t);
  if (!a && !h) return null;
  const from = unit(h ? h[4] : a![2]);
  const and = a?.[4] ? unit(a[4]) : null;
  const to = unit(h ? h[1] : a![5]);
  const x = h ? (h[2] ? 1 : Number(h[3])) : Number(a![1]);
  const y = a?.[3] ? Number(a[3]) : 0;
  if (!from || !to || from.kind !== to.kind || from === to || (a?.[4] && and?.kind !== from.kind)) return null;
  let v: number;
  if (from.kind === "land") {
    const as = (n: number, u: Unit) => convertLand(n, u.land!).find((r) => r.id === to.land)!.value;
    v = roundLand(as(x, from) + (and ? as(y, and) : 0));
  } else if (from.kind === "heat") {
    if (and) return null;
    const c = from.n === 1 ? x : from.n === 2 ? ((x - 32) * 5) / 9 : x - 273.15;
    v = to.n === 1 ? c : to.n === 2 ? (c * 9) / 5 + 32 : c + 273.15;
  } else v = (x * from.n + (and ? y * and.n : 0)) / to.n;
  const out = said(v, lang);
  if (!out) return null;
  const one: Record<string, string> = { feet: "foot", inches: "inch", "square feet": "square foot", hectares: "hectare" };
  const name = (u: Unit, of: number) => (lang === "bn" || of !== 1 ? u[lang] : (one[u.en] ?? (/^[a-z]{4,}s$/.test(u.en) ? u.en.slice(0, -1) : u.en)));
  const left = `${said(x, lang)} ${name(from, x)}${and ? ` ${said(y, lang)} ${name(and, y)}` : ""}`;
  const note = from.kind === "land" ? (lang === "bn" ? " এলাকাভেদে বিঘা, কাঠা ও গণ্ডার মাপ আলাদা হতে পারে; এটা সরকারি মাপ।" : " Local sizes of a bigha, katha or ganda can differ; this is the standard one.") : [from, to].some((u) => u.en === "maunds") ? (lang === "bn" ? " বাজারে অনেক জায়গায় ৪০ কেজিতে এক মণ ধরা হয়।" : " Many markets count 40 kg as a maund.") : "";
  return lang === "bn" ? `${left} = **${out} ${name(to, v)}**।${note}` : `${left} = **${out} ${name(to, v)}**.${note}`;
}
