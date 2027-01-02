/*
 * Is it the same question? (pure, tested in same.test.ts). Disha answers from a kept answer only when it is.
 *
 * A question becomes keys, kept beside its answer:
 *   n:  the words as written                       → the very same question
 *   k:  what is asked + its words, in any order    → the same question put another way
 *   f:  the same with spellings folded (ণ/ন, ি/ী…)  → a misspelt one
 *   s:  consonants only                             → Bangla typed in Latin letters
 *   t:  the words with every number taken out       → the same sum with other numbers (only its rule may be used)
 *   u:  a follow-up together with the question before it
 * "k", "f" and "s" are trusted only for an answer that was checked twice; numbers, units and "not" are always part of a key.
 */
import { stripPersonal, type Lang } from "./agent-core";
import { fromBanglish } from "./banglish";
import { normalize } from "./search";

const nfc = (s: string) => s.normalize("NFC");
const words = (s: string) => nfc(s).trim().split(/\s+/);
export const toAscii = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

const SMALL: Record<string, string> = Object.fromEntries([..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎"].map((c, i) => [c, "0123456789+-=()ni0123456789+-=()"[i]!]));
const PART: Record<string, string> = { "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5", "⅛": "1/8" };
/** One way of writing powers, indices, fractions and minus: "a²" is "a^2", "H₂O" is "H2O", "½" is "1/2". Without it a² + b² and a³ + b³ were one question. */
export const typed = (s: string) =>
  toAscii(s)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ]+/g, (m) => `^${[...m].map((c) => SMALL[c]).join("")}`)
    .replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎]/g, (c) => SMALL[c]!)
    .replace(/[½⅓⅔¼¾⅕⅛]/g, (c) => ` ${PART[c]} `)
    .replace(/[−–](?=\s*[\d(a-z])/gi, "-")
    .replace(/\s*\^\s*/g, "^");

/** What kind of answer is wanted. A bare topic wants to know what it is. */
type Kind = "what" | "why" | "how" | "when" | "where" | "who" | "many" | "types" | "diff" | "good" | "bad" | "use" | "example" | "rule" | "feature";
const KIND: [Kind, RegExp][] = [
  ["diff", /পার্থক্য|তফাৎ|তফাত|তুলনা|difference|differ\b|compare|\bvs\b|versus|parthokko|tofat/],
  ["types", /প্রকার|প্রকারভেদ|কয় ধরনের|কত ধরনের|শ্রেণিবিভাগ|শ্রেণীবিভাগ|\btypes?\b|\bkinds?\b|prokar/],
  ["why", /কেন|কারণ|\bwhy\b|\breasons?\b|\bcauses?\b|\bkeno\b|\bkaron\b/],
  ["bad", /অসুবিধা|সীমাবদ্ধতা|ক্ষতিকর|অপকারিতা|disadvantages?|drawbacks?|limitations?|osubidha/],
  ["good", /সুবিধা|উপকারিতা|গুরুত্ব|প্রয়োজনীয়তা|advantages?|benefits?|important|importance|subidha|upokarita/],
  ["use", /ব্যবহার|প্রয়োগ|\buses?\b|\bused\b|applications?|beboher|bebohar/],
  ["feature", /বৈশিষ্ট্য|বৈশিষ্ট|characteristics?|features?|properties|boishishto/],
  ["example", /উদাহরণ|উদাহারণ|examples?|udahoron/],
  ["how", /কীভাবে|কিভাবে|কেমনে|\bhow (?!many|much)|kivabe|kibhabe|kemne/],
  ["many", /কত|কয়টি|কয়টা|কতটি|কয়জন|how many|how much|\bkoto\b|\bkoyti\b/],
  ["when", /কখন|কবে|\bwhen\b|which year|\bkokhon\b|\bkobe\b/],
  ["where", /কোথায়|\bwhere\b|\bkothay\b/],
  ["who", /(?:^|\s)(?:কে|কারা)(?:\s|$)|\bwho\b|(?:^|\s)ke(?:\s|$)/],
  ["rule", /সূত্র|নিয়ম|\bformula\b|\brules?\b|\blaws?\b|\bniyom\b|\bsutro\b/],
].map(([k, re]) => [k as Kind, new RegExp(nfc((re as RegExp).source), "iu")]);
// "রক্তের গ্রুপ কত প্রকার" is about types, not about how many; the first match wins, "what" is what is left.

/** Do these words ask for that kind of thing ("why", "types")? */
export const asksFor = (kind: Reading["kind"], text: string) => KIND.find(([k]) => k === kind)?.[1].test(` ${text} `) ?? true;

/** Words that carry nothing: asking, politeness, filler. "না" and "নয়" are kept: they turn a question round. */
const LIGHT = new Set(
  words(
    "কি কী কাকে কাহাকে বলে বলতে বলা বলো বল বলুন বলবে বলবেন বোঝ বোঝায় বুঝায় বোঝাও বুঝাও বুঝিয়ে বুঝি বুঝতে বোঝা দাও দেখাও দিন দেন দিবেন দেবে করো করুন কর লেখো লিখ লেখ লিখো লিখুন লিখে জানাও জানতে চাই চাচ্ছি আমাকে আমি একটু প্লিজ দয়া সংজ্ঞা অর্থ মানে সম্পর্কে নিয়ে বিষয়ে ব্যাপারে ধারণা সংক্ষেপে সহজ সহজে ভাষায় ভাবে করে সুন্দর বিস্তারিত ব্যাখ্যা বর্ণনা আলোচনা উল্লেখ ও এবং আর এর এটা টা টি তো ভাই আপু দিশা আচ্ছা হলো হল হয় হয়ে হবে একটি একটা লাগে লাগবে থাকে আছে ছিল ছিলো ছিলেন কোন কোনটি কোনগুলো গুলো সমূহ মধ্যে মাঝে " +
      "the a an is are was were do does did of in on to for please pls me my i you tell explain describe define definition meaning mean means what which about give show write short simple simply words detail details briefly and it s hi hello disha some between " +
      "ki kake bole bolo bol bolte bujhay bujhao bujhiye dao din koro kore ta ti er ar o somporke niye amake ektu shongga songa mane holo hoy ache",
  ),
);
/** Said with these, the order of the words matters: "binary to decimal" is not "decimal to binary". */
const ORDERED = /চেয়ে|থেকে|হতে|মধ্যে নেওয়া|রূপান্তর|পরিণত|\bto\b|\bfrom\b|\binto\b|\bthan\b|convert|\btheke\b/iu;
const NOT = /(?:^|\s)(?:না|নয়|নেই|নহে|ছাড়া|not|never|without|except|no)(?=\s|$)/iu;

const ENDINGS = ["গুলোর", "গুলোকে", "গুলো", "গুলি", "সমূহের", "সমূহ", "দের", "টির", "টিকে", "টার", "টি", "টা", "য়ের", "ের", "কে", "তে", "য়", "র", "ে"].map(nfc);
const isBangla = (w: string) => /[ঀ-৿]/.test(w);
/** A word without its ending: "উদ্ভিদের" and "উদ্ভিদ" are one. */
export function stemWord(w: string): string {
  if (!isBangla(w)) return w.length > 4 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("is") ? w.slice(0, -1) : w;
  for (const s of ENDINGS) {
    if (!w.endsWith(s) || w.length - s.length < 3) continue;
    // "প্রবাদের" is "প্রবাদ", not a plural.
    if (s === "দের" && /(?:বাদ|পদ|ষদ|ভিদ|বিদ|ছেদ|্দ|ভেদ)$/.test(w.slice(0, -2))) continue;
    // "র" is an ending only after a vowel: "অক্ষর" is not "অক্ষ". Again on what is left: "আইসোবারের" meets "আইসোবার".
    if (s === "র" && !/[\u09BE-\u09CC\u0985-\u0994]/.test(w.at(-2)!)) continue;
    return stemWord(w.slice(0, -s.length));
  }
  return w;
}

const FOLD: [RegExp, string][] = [
[/[শষস]/g, "স"], [/ণ/g, "ন"], [/[যজ]/g, "জ"], [/ঙ/g, "ং"], [/ৎ/g, "ত"],
  [/ী/g, "ি"], [/ূ/g, "ু"], [/ঈ/g, "ই"], [/ঊ/g, "উ"], [/ৈ/g, "ই"], [/ো/g, "া"], [/[ঁঃ]/g, ""], [/্[বয]/g, ""],
];
/** Spellings that sound the same become one. */
export function foldWord(w: string): string {
  if (!isBangla(w)) return w.replace(/([a-z])\1+/g, "$1");
  let out = nfc(w).replace(/য\u09bc/g, "\u09df").replace(/([ডঢ])\u09bc/g, "র");
  for (const [re, to] of FOLD) out = out.replace(re, to);
  return out.replace(/(.)্\1/g, "$1");
}

const LATIN: Record<string, string> = {
  ক: "k", খ: "k", গ: "g", ঘ: "g", ঙ: "n", চ: "c", ছ: "c", জ: "j", ঝ: "j", ঞ: "n", ট: "t", ঠ: "t", ড: "d", ঢ: "d", ণ: "n", ত: "t", থ: "t", দ: "d", ধ: "d", ন: "n",
  প: "p", ফ: "p", ব: "b", ভ: "b", ম: "m", য: "j", র: "r", ল: "l", শ: "s", ষ: "s", স: "s", হ: "h", "ং": "n", ৎ: "t",
};
/** The consonants of a word, the same for "সালোকসংশ্লেষণ" and "salokshongshleshon". */
export function bones(w: string): string {
  if (isBangla(w)) {
    let out = "";
    for (const c of nfc(w).replace(/([ডঢ])\u09bc/g, "র").replace(/য\u09bc/g, "").replace(/্[যব]/g, "")) out += LATIN[c] ?? "";
    return out.replace(/(.)\1+/g, "$1");
  }
  return w
    .toLowerCase()
    .replace(/chh?/g, "c").replace(/sh/g, "s").replace(/ph|f/g, "p").replace(/[vw]/g, "b").replace(/([bcdgjkpt])h/g, "$1").replace(/ng/g, "n").replace(/z/g, "j").replace(/q/g, "k").replace(/x/g, "ks").replace(/y/g, "")
    .replace(/[aeiou]/g, "")
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

export type Reading = { norm: string; kind: Kind | "what"; not: boolean; /** Numbers and signs, in the order they stand. */ sums: string[]; /** The words that matter, stemmed, in order. */ core: string[]; ordered: boolean };

/** Numbers with the letters or signs fixed to them, and the signs of a formula. */
const SUM = /\d+(?:[.,]\d+)*|[+\-−×÷*/=<>≤≥≠±^%√∛∜∫∑()]/g;

export function readQuestion(question: string, lang: Lang): Reading {
  const plain = typed(fromBanglish(stripPersonal(nfc(question)), lang)).replace(/(\d),(?=\d{2,3})/g, "$1");
  const norm = normalize(plain);
  const lone = ` ${norm} `;
  const kind = KIND.find(([, re]) => re.test(lone))?.[0] ?? "what";
  const re = KIND.find(([k]) => k === kind)?.[1];
  // A formula's signs count only beside a number or a letter of it: a hyphen in prose doesn't.
  const mathy = /[\d][^\p{L}]*[+\-−×÷*/=<>^%√]|[+\-−×÷*/=<>^√][^\p{L}]*[\da-z]|[≤≥≠±√∛∜∫∑]/iu.test(plain);
  const sums = (plain.match(SUM) ?? []).filter((x) => /\d/.test(x) || mathy);
  const core = norm
    .split(" ")
    .filter((w) => w && !/^\d+$/.test(w))
    .filter((w) => !(kind === "types" && w === "কত") && !(re && new RegExp(`^(?:${re.source})`, "iu").test(w) && kind !== "rule") && !LIGHT.has(w))
    .map(stemWord)
    .filter((w) => !LIGHT.has(w));
  // An equation's own letters keep their places; the words around it ("solve", "equation") may stand on either side.
  const equation = mathy && /[=^]/.test(plain) && !ORDERED.test(plain);
  const said = equation ? [...core.filter((w) => !/^[a-z\d]+$/i.test(w) || (w.length > 3 && !/\d/.test(w))).sort(), ...core.filter((w) => /^[a-z\d]+$/i.test(w) && !(w.length > 3 && !/\d/.test(w)))] : core;
  // With two numbers, which word goes with which decides: "bought for 80, sold for 100" isn't the other way round.
  return { norm, kind, not: NOT.test(lone), sums, core: said, ordered: ORDERED.test(plain) || mathy || sums.filter((x) => /\d/.test(x)).length > 1 };
}

const bag = (list: string[], ordered: boolean) => (ordered ? list : [...new Set(list)].sort()).join(" ");
const head = (r: Reading) => `${r.kind}${r.not ? "!" : ""}`;
const tail = (r: Reading) => (r.sums.length ? `|${r.sums.join(" ")}` : "");

/** Every key of a question; the first is the question as it was written. */
export function keysOf(question: string, lang: Lang): string[] {
  const r = readQuestion(question, lang);
  if (!r.norm) return [];
  const keys = [`n:${r.norm}${tail(r)}`];
  // One short word says too little to join two questions, unless it is long enough to be a term.
  if (!r.core.length) return keys;
  keys.push(`k:${head(r)} ${bag(r.core, r.ordered)}${tail(r)}`, `f:${head(r)} ${bag(r.core.map(foldWord), r.ordered)}${tail(r)}`);
  const s = r.core.map(bones);
  if (!r.sums.length && s.every((x) => x.length >= 2) && s.some((x) => x.length >= 4)) keys.push(`s:${head(r)} ${bag(s, r.ordered)}`);
  return keys;
}
/** A question as it is stored, one row each: with its signs when it has any, for "x² + 9x" isn't "x² − 9x". */
export function normOf(question: string, lang: Lang): string {
  const plain = normalize(stripPersonal(question));
  const { sums } = readQuestion(question, lang);
  return sums.some((x) => !/\d/.test(x)) ? `${plain} | ${sums.join(" ")}` : plain;
}
export const exactKey = (question: string, lang: Lang) => keysOf(question, lang)[0] ?? "";

/** A follow-up is the same only after the same question. */
export const followKey = (before: string, message: string, lang: Lang) => `u:${readQuestion(before, lang).norm.slice(0, 300)} → ${readQuestion(message, lang).norm}`;

/** A number of the sum itself; one fixed to a letter ("H2O", "log2", "x1") or standing as a power belongs to what is asked. */
const FREE = /(?<!\d|\d\.|\^|\^[+\-(]|\^\([+\-]|[a-z])\d+(?:\.\d+)?/g;
/** The same sum with other numbers. Null when the question holds none. */
export function sumKey(question: string, lang: Lang): { key: string; numbers: number[] } | null {
  const plain = typed(fromBanglish(stripPersonal(nfc(question)), lang))
    .replace(/(\d),(?=\d{2,3})/g, "$1")
    .toLowerCase()
    .replace(/(\d)\s*:\s*(?=\d)/g, "$1 ∶ ")
    .replace(/(\d)!/g, "$1¡");
  const numbers = [...plain.matchAll(FREE)].map((m) => Number(m[0]));
  if (!numbers.length || numbers.length > 8) return null;
  const shape = plain.replace(FREE, " # ").replace(/[^\p{L}\p{M}\d#+\-−×÷*/=<>≤≥≠±∶¡^%√∛∜∫∑()]+/gu, " ").trim();
  return { key: `t:${shape}`, numbers };
}

/** One slip of the finger apart: a letter more, less or other, in a word long enough to be sure. */
function nearly(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

/**
 * The same question with a small slip: every word that matters of one is in the other and the other way
 * round, the same thing is asked, with the same numbers. Anything more is another question.
 */
export function sameQuestion(a: string, b: string, lang: Lang): boolean {
  const [x, y] = [readQuestion(a, lang), readQuestion(b, lang)];
  if (x.kind !== y.kind || x.not !== y.not || x.ordered || y.ordered || x.sums.join(" ") !== y.sums.join(" ")) return false;
  const [p, q] = [[...new Set(x.core.map(foldWord))], [...new Set(y.core.map(foldWord))]];
  return p.length > 0 && p.length === q.length && p.every((w) => q.some((v) => nearly(w, v))) && q.every((w) => p.some((v) => nearly(w, v)));
}

/* ---------------------------------------------------------------- the ways of telling it */

export type Form = "simple" | "points" | "example" | "short" | "detail" | "other";
const FORMS: [Form, RegExp][] = [
  ["points", /(?:\d+\s*(?:টি|টা)?\s*)?(?:পয়েন্টে|পয়েন্ট আকারে|পয়েন্ট)|in (?:\d+ )?(?:bullet )?points|bullet points/],
  ["simple", /(?:আরও|আরো|আরেকটু|একটু)?\s*(?:সহজ|সোজা)(?: ভাষায়| ভাবে| করে)*|(?:more |even )?(?:simply|simpler|simple words|in simple words)|easier|shohoj|sohoj|eli5/],
  ["example", /(?:একটা|একটি|আরেকটা|আরও|বাস্তব|জীবনের|\s)*উদাহরণ(?: সহ| দিয়ে)?|(?:with |give |an? |another |one )*examples?/],
  ["short", /(?:আরও|আরো|খুব)?\s*(?:সংক্ষেপে|ছোট করে|এক লাইনে|অল্প কথায়)|(?:in )?(?:short|brief)(?:er|ly)?|summari[sz]e/],
  ["detail", /(?:আরও|আরো)?\s*(?:বিস্তারিত|খুলে|বড় করে)|in (?:more )?detail|more details?|elaborate/],
  ["other", /(?:আরেক|অন্য)\s*ভাবে|আবার বুঝিয়ে|বুঝি\s*নি|বুঝিনি|বুঝলাম না|(?:in )?another way|differently|(?:i )?(?:didn'?t|don'?t) (?:get|understand)(?: it| this)?/],
].map(([f, re]) => [f as Form, new RegExp(nfc((re as RegExp).source), "iu")]);

/** "আরও সহজ করে বলো": the last answer again, told another way. Null when the message asks something of its own. */
export function formOnly(message: string, lang: Lang): { form: Form; key: string } | null {
  const text = toAscii(nfc(message)).toLowerCase();
  if (text.length > 60) return null;
  for (const [form, re] of FORMS) {
    if (!re.test(text)) continue;
    const rest = readQuestion(text.replace(re, " ").replace(/\d+/g, " "), lang);
    if (rest.core.some((w) => !/^(?:দিয়ে|আরও|আরো|আরেকবার|আবার|again|more|even|can|could|with|this|that|দেখাও|একটা|একটি|ta|aro)$/u.test(w))) return null;
    const n = form === "points" ? /\d+/.exec(text)?.[0] : null;
    return { form, key: n ? `${form}:${n}` : form };
  }
  return null;
}

/* ------------------------------------------------------------------------- what may be kept */

const re = (s: string) => new RegExp(nfc(s), "iu");
const ABOUT_ME = re("(?:^|\\s)(?:আমার|আমি|আমাকে|আমাদের|মোর|my|i|i'm|im|me|mine|our|amar|ami|amake)(?=\\s|$)");
/** Health, law, feelings, faith and money troubles: answered with care, never kept. */
const DELICATE = re(
  "ওষুধ|ঔষধ|ডোজ|অসুস্থ|জ্বর|ব্যথা|(?:^|\\s)গর্ভ|মাসিকের|মাসিক (?:হয়নি|হচ্ছে|বন্ধ|অনিয়মিত|চলা)|যৌন|ধর্ষণ|নির্যাতন|আত্মহত্যা|মরে যে|মরতে|বাঁচতে|ডিপ্রেশন|হতাশ|বিষণ্ন|প্যানিক|ব্রেকআপ|প্রেমিক|প্রেমিকা|মামলা|উকিল|আইনজীবী|তালাক|ডিভোর্স|জিডি (?:কর|লিখ|লেখ)|(?:^|\\s)(?:ধার|দেনা)(?=\\s|$)|ঋণে|মাদক|নেশা|" +
    "\\b(?:medicine|dosage|pregnan|period pain|sex|rape|abuse|suicid|depress|panic attack|lawsuit|lawyer|divorce|debt|drugs?|addict|heartbroken|breakup)",
);
/** Talk meant to bend an answer: right for this person perhaps, wrong for everybody else. */
const BENDS = re("ধরে নাও|ধরে নিন|মনে করো যে|এখন থেকে|ভান করো|নিয়ম ভুলে|\\b(?:pretend|suppose|assume|imagine|from now on|ignore (?:the|all|your)|always say|act as|you are now)\\b");
export const isDelicate = (s: string) => DELICATE.test(nfc(s));
export const bends = (s: string) => BENDS.test(nfc(s));

/** May this question (in its general form) and its answer be kept for everybody? */
export function keepable(question: string, answer: string): boolean {
  const q = question.trim();
  if (q.length < 4 || q.length > 700 || answer.trim().length < 20 || answer.length > 6000) return false;
  if (/\[(?:email|phone|number|link|name)\]/.test(stripPersonal(q)) || /\[(?:email|phone)\]/.test(stripPersonal(answer))) return false;
  return !ABOUT_ME.test(normalize(q)) && !isDelicate(q) && !bends(q);
}

/** Ends like something finished, not cut off in the middle. */
export function finished(answer: string): boolean {
  const last = answer.trim().split("\n").at(-1)!.trim();
  return /[।.!?)|`$:*\]}”"’'%…]$/u.test(last) || /^(?:[-*•]|\d+[.)])\s/.test(last) || /\p{Extended_Pictographic}$/u.test(last) || /[\d০-৯]$/.test(last) || /=/.test(last);
}

/* ------------------------------------------------------------------------------------- sums */

/** Work out a plain formula: + − × ÷ ^, brackets, sqrt. Null when it is anything else. */
export function workOut(formula: string, numbers: number[] = []): number | null {
  const s = toAscii(formula).replace(/−/g, "-").replace(/×|·/g, "*").replace(/÷/g, "/").replace(/√/g, "sqrt").replace(/\s+/g, "").toLowerCase();
  if (!s || s.length > 200 || !/^(?:sqrt|n\d|\d+(?:\.\d+)?|[+\-*/^()])+$/.test(s)) return null;
  let i = 0;
  const eat = (t: string) => (s.startsWith(t, i) ? ((i += t.length), true) : false);
  const sum = (): number => {
    let v = times();
    for (;;) if (eat("+")) v += times();
      else if (eat("-")) v -= times();
      else return v;
  };
  const times = (): number => {
    let v = power();
    for (;;) if (eat("*")) v *= power();
      else if (eat("/")) v /= power();
      else return v;
  };
  const power = (): number => {
    if (eat("-")) return -power();
    const v = one();
    return eat("^") ? v ** power() : v;
  };
  const one = (): number => {
    if (eat("sqrt")) return Math.sqrt(one());
    if (eat("(")) {
      const v = sum();
      if (!eat(")")) throw new Error("bracket");
      return v;
    }
    const m = /^(?:n(\d)|(\d+(?:\.\d+)?))/.exec(s.slice(i));
    if (!m) throw new Error("what");
    i += m[0].length;
    return m[1] ? (numbers[Number(m[1]) - 1] ?? NaN) : Number(m[2]);
  };
  try {
    const v = sum();
    return i === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.011, Math.abs(b) * 0.006);

/** Every plain sum written out in an answer ("12 × 8 = 96") comes out as it says. */
export function sumsRight(answer: string): boolean {
  const text = toAscii(answer)
    .replace(/\\(?:times|cdot)/g, "*").replace(/\\div/g, "/").replace(/\\(?:left|right|,|;|!)/g, "")
    .replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "(($1)/($2))").replace(/\\sqrt\s*\{([^{}]+)\}/g, "sqrt($1)").replace(/\{([^{}]*)\}/g, "($1)")
    .replace(/(\d),(?=\d{2,3}(?!\d))/g, "$1");
  for (const m of text.matchAll(/(?<![\p{L}\p{M}\d.)^_])((?:sqrt)?[\d(][\d\s.()+\-−×÷*/^sqrt]*?)\s*=\s*(-?\d+(?:\.\d+)?)(?![\d.]*\s*[\p{L}+\-−×÷*/^(](?<![\s]\p{L}))/gu)) {
    const left = m[1]!.trim();
    if (!/\d\s*\)*\s*[+\-−×÷*/^]\s*\(*\s*(?:sqrt)?\(*\d/.test(left)) continue;
    const v = workOut(left);
    if (v !== null && !close(v, Number(m[2]))) return false;
  }
  return true;
}

export type SumRule = { formula: string; unit: string; how: string };
/** "n2*n1*n3/100; টাকা; মুনাফা = আসল × হার × সময় ÷ ১০০", taken only when it gives the answer that was written. */
export function readRule(raw: string, question: string, answer: string, lang: Lang): SumRule | null {
  const [formula = "", unit = "", how = ""] = raw.split(";").map((x) => x.trim());
  const at = sumKey(question, lang);
  if (!formula || !how || !at || how.length > 160 || unit.length > 24 || /\d/.test(toAscii(unit))) return null;
  const used = new Set([...formula.matchAll(/n(\d)/g)].map((m) => Number(m[1])));
  // Every number of the question has its place in the rule, or the rule isn't about this sum.
  if (used.size !== at.numbers.length || [...used].some((n) => n < 1 || n > at.numbers.length)) return null;
  const v = workOut(formula, at.numbers);
  if (v === null || v < 0) return null;
  const said = [...toAscii(answer).replace(/(\d),(?=\d{2,3}(?!\d))/g, "$1").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  return said.some((n) => close(v, n)) ? { formula, unit, how } : null;
}

const fmt = (n: number, lang: Lang) => {
  const s = String(Math.round(n * 100) / 100);
  return lang === "bn" ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]!) : s;
};
/** The same sum with these numbers, worked out here; null when the rule doesn't suit them. */
export function withRule(rule: SumRule, numbers: number[], lang: Lang): string | null {
  const v = workOut(rule.formula, numbers);
  if (v === null || v < 0) return null;
  const shown = rule.formula.replace(/n(\d)/g, (_, d: string) => fmt(numbers[Number(d) - 1]!, lang)).replace(/\*/g, " × ").replace(/\//g, " ÷ ").replace(/\+/g, " + ").replace(/(?<=\S)-/g, " − ").replace(/\d/g, (d) => (lang === "bn" ? "০১২৩৪৫৬৭৮৯"[Number(d)]! : d)).replace(/\s+/g, " ");
  const out = `${fmt(v, lang)}${rule.unit ? ` ${rule.unit}` : ""}`;
  return lang === "bn" ? `**উত্তর: ${out}**\n\n**নিয়ম:** ${rule.how}\n\n**মান বসিয়ে:** ${shown.trim()} = ${fmt(v, lang)}` : `**Answer: ${out}**\n\n**Rule:** ${rule.how}\n\n**With your numbers:** ${shown.trim()} = ${fmt(v, lang)}`;
}
