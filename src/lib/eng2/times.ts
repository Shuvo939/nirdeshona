import type { Tense } from "./verbs";

/* Which tense a time phrase asks for. A phrase no rule covers gets no answer, never a guess. */
export type TimeSays = { tense: Tense | null; why: string; also?: string };

const UNIT = "(?:second|minute|hour|day|week|month|year|decade|night|morning|evening|afternoon|century|friday|saturday|sunday|monday|tuesday|wednesday|thursday|january|february|march|april|may|june|july|august|september|october|november|december|winter|summer|spring|autumn|eid|time|friday night)s?";
const RULES: [RegExp, Tense | null, string, string?][] = [
  [/^(at )?this time (tomorrow|next .+)$/, "future-cont", "সামনের এক নির্দিষ্ট মুহূর্তে কাজটি চলতে থাকবে।"],
  [/^by (tomorrow|next .+|then|the end of (this|next) .+)$/, "future-perf", "by মানে সেই সময়ের আগেই শেষ।", "by then অতীতের গল্পে এলে past perfect।"],
  [/^before .+(ed|came|went|left|began|rang|got|rose|set|broke|fell)( .*)?$/, "past-perf", "অতীতের দুটি কাজ। before-এর আগের কাজটি আগে ঘটেছে।", "before ক্রমটা বলেই দেয়, তাই অনেক সময় simple past-ও চলে।"],
  [/^(at that (time|moment)|(at .+ )(yesterday|last night)|all (day|night) yesterday)$/, "past-cont", "অতীতের এক মুহূর্তে কাজটি চলছিল।", "হঠাৎ ঘটে শেষ হলে simple past: The bus left at 8 pm yesterday."],
  [new RegExp(`^(yesterday( .+)?|the day before yesterday|(.+ )?ago|last ${UNIT}|the other day|once upon a time|long ago|in (my|his|her|our) childhood)$`), "past", "সময়টি শেষ হয়ে গেছে, তাই V2। এর সাথে has বা have বসে না।"],
  [/^(now|right now|just now|at (this|the) moment|at present|look!?|listen!?|look|still now)$/, "present-cont", "কথা বলার মুহূর্তেই চলছে।", "know, like, want-এর মতো অবস্থার verb হলে simple present। আর just now মানে \"একটু আগে\" হলে simple past।"],
  [new RegExp(`^(every ${UNIT}|every other .+|always|usually|often|sometimes|seldom|rarely|generally|daily|normally|(once|twice|.+ times) a ${UNIT}|on (mon|tues|wednes|thurs|fri|satur|sun)days|regularly)$`), "present", "বারবার ঘটে, অভ্যাস। একজন হলে verb-এ s।", "অতীতের অভ্যাস হলে simple past।"],
  [/^(just|already|yet|recently|lately|ever|so far|till now|up to now)$/, "present-perf", "শেষ হয়েছে, কিন্তু কখন তা বলা নেই। ফল এখন আছে।", "recently দিয়ে simple past-ও লেখা হয়।"],
  [/^since .+$/, "present-perf-cont", "তখন শুরু, এখনো চলছে।", "know, be-এর মতো অবস্থার verb হলে present perfect: I have known him since 2010."],
  [new RegExp(`^for .*\\b${UNIT}$`), "present-perf-cont", "এতক্ষণ ধরে চলছে, এখনো থামেনি।", "কাজটি শেষ হয়ে গেলে simple past: He lived here for two years."],
  [new RegExp(`^(tomorrow( .+)?|the day after tomorrow|next ${UNIT}|soon|very soon|in the future|in the near future|in (a|an|one|two|three|four|five|ten|a few|\\d+) ${UNIT}|one day)$`), "future", "এখনো হয়নি, সামনে হবে।", "আগে থেকে ঠিক করা থাকলে present continuous-ও চলে: We are leaving tomorrow."],
  [new RegExp(`^(today|tonight|this ${UNIT}|at \\d.*|at (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve).*|never|when .+|while .+)$`), null, "শুধু এটুকুতে tense ঠিক হয় না। কাজটি হয়ে গেছে, চলছে, না সামনে হবে, sentence-এর বাকি অংশে দেখো।"],
];

export function tenseOf(phrase: string, year = new Date().getFullYear()): TimeSays | null {
  const p = phrase.toLowerCase().trim().replace(/[.,?]+$/, "").replace(/\s+/g, " ");
  if (!p) return null;
  const y = p.match(/^(?:in|on .+) (\d{4})$/)?.[1];
  if (y) {
    if (+y < year) return { tense: "past", why: `${y} সাল পেরিয়ে গেছে, তাই V2।` };
    if (+y > year) return { tense: "future", why: `${y} সাল এখনো আসেনি।` };
    return { tense: null, why: "এই বছর এখনো চলছে। কাজটি হয়ে গেছে না হবে, sentence-এ দেখো।" };
  }
  const by = p.match(/^by (\d{4})$/)?.[1];
  if (by) return +by > year ? { tense: "future-perf", why: "by মানে সেই সময়ের আগেই শেষ।" } : { tense: "past-perf", why: "অতীতের এক সময়ের আগেই শেষ হয়েছিল।" };
  for (const [re, tense, why, also] of RULES) if (re.test(p)) return { tense, why, also };
  return null;
}

/** Tenses that get mixed up, side by side. */
export const PAIRS: { a: Tense; b: Tense; sa: string; sb: string; tell: string }[] = [
  { a: "past", b: "present-perf", sa: "I lost my pen yesterday.", sb: "I have lost my pen.", tell: "কখন হারিয়েছে বলা থাকলে past। সময় বলা নেই, কলমটি এখনো নেই, তখন present perfect।" },
  { a: "present", b: "present-cont", sa: "She teaches maths.", sb: "She is teaching now.", tell: "প্রথমটি তার পেশা, এই মুহূর্তে হয়তো ঘুমাচ্ছে। দ্বিতীয়টি এখনই চলছে।" },
  { a: "past-cont", b: "past", sa: "I was cooking …", sb: "… when he knocked.", tell: "লম্বা কাজটি চলছিল, ছোট কাজটি মাঝখানে ঘটল।" },
  { a: "past-perf", b: "past", sa: "The train had left …", sb: "… before we reached the station.", tell: "দুটিই অতীত। আগে যেটি ঘটেছে, সেটিতে had + V3।" },
  { a: "present-perf", b: "present-perf-cont", sa: "I have read the book.", sb: "I have been reading for an hour.", tell: "প্রথমটিতে পড়া শেষ। দ্বিতীয়টিতে এখনো পড়ছি।" },
  { a: "future", b: "future-perf", sa: "I will finish it on Friday.", sb: "I will have finished it by Friday.", tell: "on Friday: সেদিনই শেষ করব। by Friday: শুক্রবার আসার আগেই শেষ থাকবে।" },
];
