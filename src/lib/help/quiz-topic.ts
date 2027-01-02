import type { Lang } from "./agent-core";
import type { QuizPart } from "./skill-parts";

/*
 * Which part of our question bank somebody wants to be asked from, read from their words (pure, no AI).
 * It picks only what was plainly named: an unknown topic gives nothing and goes on to the teacher, never to
 * a quiz on something else.
 */
export type BankTopic = {
  level: string; levelBn: string; levelEn: string;
  subjectId: string; subject: string; subjectBn: string; subjectEn: string;
  chapterId: string | null; chapterBn: string | null; chapterEn: string | null;
  lang: Lang; n: number;
};
export const QUIZ_MIN = 3;
const QUIZ_MAX = 10;
const QUIZ_N = 5;

const fold = (s: string) => s.normalize("NFC").toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const re = (s: string) => new RegExp(s.normalize("NFC"), "giu");
/** A Bangla word begins here; endings may follow. */
const B = "(?<![\\u0980-\\u09FF])";

/** Subjects by what people call them. Others are found by their own full name. */
const SUBJECT: Record<string, RegExp> = {
  ict: re(`${B}আইসিটি(?:র|তে)?|\\bict\\b|${B}তথ্য ও যোগাযোগ প্রযুক্তি(?:র|তে)?`),
  math: re(`${B}(?:গণিত|অঙ্ক|অংক|ম্যাথ)(?:ের|ে)?|\\b(?:maths?|mathematics|gonit)\\b`),
  english: re(`${B}(?:ইংরেজি|ইংলিশ)(?:র|তে)?|\\b(?:english|ingreji)\\b`),
  bangla: re(`${B}বাংলা(?:র|তে|য়)?(?![\\u0980-\\u09FF])|\\b(?:bangla|bengali)\\b`),
  science: re(`${B}বিজ্ঞান(?:ের|ে)?(?![\\u0980-\\u09FF])|\\b(?:general )?science\\b`),
  bgs: re(`${B}বাংলাদেশ ও বিশ্ব ?পরিচয়(?:ের)?|\\bbgs\\b`),
  gk: re(`${B}সাধারণ জ্ঞান(?:ের)?|\\b(?:gk|general knowledge)\\b`),
};
const LEVEL: [RegExp, (m: RegExpExecArray) => string][] = [
  [re(`${B}(?:এইচ ?এস ?সি|একাদশ|দ্বাদশ|ইন্টার)(?:র|ের|তে)?(?: শ্রেণির?)?|\\b(?:hsc|class 1[12])\\b(?:-?র)?`), () => "hsc"],
  [re(`${B}এস ?এস ?সি(?:র|ের|তে)?|\\b(?:ssc|class (?:9|10))\\b(?:-?র)?`), () => "ssc"],
  [re(`${B}(?:চাকরি|বিসিএস|নিয়োগ)(?:র|ের)?|\\b(?:bcs|job)\\b`), () => "job"],
  [re(`${B}ভর্তি(?:র)?(?: পরীক্ষার?)?|\\badmission\\b`), () => "admission"],
  [re(`(?:${B}(?:ক্লাস|শ্রেণি)|\\bclass) ?([678])\\b|([678])(?:ম|ষ্ঠ)? শ্রেণির?`), (m) => `class-${m[1] ?? m[2]}`],
];
const ORDER = ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম", "ষষ্ঠ", "সপ্তম", "অষ্টম", "নবম", "দশম"].map((w) => w.normalize("NFC"));
const CHAPTER = re(`(?:${B}অধ্যায়(?:ের)?|\\b(?:chapter|ch|odh?yay|oddhay)\\b)\\.? ?(?:নম্বর |no\\.? ?)?(\\d{1,2})(?:-?(?:এর|র|তে|er))?(?!\\d)|(\\d{1,2}) ?(?:ম|য়|র্থ|ষ্ঠ|st|nd|rd|th|no|number|নম্বর|নং)? ?(?:অধ্যায়|chapter)(?:ের|ে|টা)?|(${ORDER.join("|")}) অধ্যায়(?:ের|ে)?`);
const COUNT = re(`(\\d{1,2}|এক|দুই|তিন|চার|পাঁচ|দশ) ?(?:টা|টি|খানা|ta|ti)? ?(?:করে )?(?=(?:এমসিকিউ|বহুনির্বাচনি|প্রশ্ন|কুইজ|mcqs?|questions?|proshno|quiz|q\\b))|(\\d{1,2}) ?(?:টা|টি|ta|ti)(?![\\u0980-\\u09FF\\w])`);
const NUMBER: Record<string, number> = { এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, দশ: 10 };
/** Words that say "ask me", not what about. */
const ASKING = re(
  `${B}(?:আমাকে|আমারে|আমার|আমি|একটা|একটি|একটু|কিছু|কয়েকটা|ছোট|এখন|আজ|থেকে|ওপর|উপর|নিয়ে|সম্পর্কে|এর|টা|টি|অধ্যায়(?:ের|ে|টা|টি)?|বিষয়ে?|পড়া|কুইজ|এমসিকিউ|বহুনির্বাচনি|প্রশ্ন(?:গুলো)?|পরীক্ষা|যাচাই|ধরো|ধরুন|ধর|করো|করুন|কর|করে|দাও|দিন|দেন|নাও|নিন|নেন|বানাও|বানিয়ে|বানান|তৈরি|চাই|দেখো|প্লিজ|দয়া|এই|এটা|পেরেছি|কিনা|কি না|পারি|বাকি|আরও|আরো|আরেকটা|আবার|র|তে)(?![\\u0980-\\u09FF])` +
    `|\\b(?:quiz(?:zes)?|me|on|from|about|the|a|an|some|few|give|ask|test|my|make|create|generate|mcqs?|questions?|please|of|this|chapter|topic|another|more|amake|amar|theke|question|proshno|koro|dhoro|dao|din|ekta|kichu|banao|er|ta|ti|i|want|for|with|is|in|to|practice)\\b|[“”"'‘’?!।.,:;()-]`,
);
/** Their own text, not our bank. */
const OWN = re(`${B}(?:নোট|লেখা|টেক্সট|পিডিএফ|ছবি|প্যারা)|\\b(?:notes?|text|lekha|paragraph|passage|pdf|photo)\\b`);

/** Might be answered from the bank: a short ask that isn't about a text of their own. */
export const fromBank = (message: string) => message.trim().split(/\s+/).length <= 40 && !new RegExp(OWN.source, "iu").test(message.normalize("NFC"));

export type Wanted = { level: string | null; subject: string | null; chapter: number | null; count: number | null; /** What is left of the message: a topic we have to find. */ rest: string };

/** The message taken apart. `subjects`: names of the bank's subjects, for those without a word of their own. */
export function wantedQuiz(message: string, subjects: { slug: string; bn: string; en: string }[] = []): Wanted {
  let t = ` ${fold(message)} `;
  const out: Wanted = { level: null, subject: null, chapter: null, count: null, rest: "" };
  const take = (r: RegExp): RegExpExecArray | null => {
    const m = new RegExp(r.source, "iu").exec(t);
    if (m) t = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`;
    return m;
  };
  for (const [r, slug] of LEVEL) {
    const m = take(r);
    if (m) {
      out.level = slug(m);
      break;
    }
  }
  const ch = take(CHAPTER);
  if (ch) out.chapter = ch[3] ? ORDER.indexOf(ch[3]) + 1 : Number(ch[1] ?? ch[2]);
  const n = take(COUNT);
  if (n) out.count = NUMBER[n[1]] ?? Number(n[1] ?? n[2]);
  for (const [slug, r] of Object.entries(SUBJECT)) {
    if (!take(r)) continue;
    out.subject = slug;
    break;
  }
  if (!out.subject) {
    const named = subjects.filter((s) => !SUBJECT[s.slug]).sort((a, b) => b.bn.length - a.bn.length).find((s) => t.includes(fold(s.bn)) || (s.en && t.includes(fold(s.en))));
    if (named) {
      out.subject = named.slug;
      t = t.replace(fold(named.bn), " ").replace(fold(named.en), " ");
    }
  }
  out.rest = t.replace(ASKING, " ").replace(/\s+/g, " ").trim();
  return out;
}

export const chapterNo = (x: BankTopic) => Number(/\d+/.exec(fold(x.chapterBn ?? ""))?.[0] ?? NaN);
/** "অধ্যায় ৩: সংখ্যা পদ্ধতি …" → its name alone. */
const nameOf = (s: string) => s.replace(/^[^:]{0,20}:\s*/, "");

export type QuizFound = { part: QuizPart } | { which: BankTopic[] } | null;

/**
 * The quiz they asked for. `which`: nothing was named, so these can be offered. Null: not in the bank.
 * `here`: the course chapter they are in, or the one a lesson of theirs was found in (a subject slug and number).
 */
export function pickQuiz(message: string, bank: BankTopic[], o: { lang: Lang; myLevel?: string | null; here?: { level: string; subject: string; chapter: number | null } | null }): QuizFound {
  const w = wantedQuiz(message, [...new Map(bank.map((b) => [b.subject, { slug: b.subject, bn: b.subjectBn, en: b.subjectEn }])).values()]);
  const count = Math.min(QUIZ_MAX, Math.max(QUIZ_MIN, w.count ?? QUIZ_N));
  const level = w.level ?? null;
  const inLevel = (b: BankTopic) => !level || b.level === level;

  let pool: BankTopic[] = [];
  const quoted = fold(message);
  // A chapter of ours by its whole name (the coach's and the start's own buttons say it so).
  const named = bank.filter((b) => b.chapterBn && inLevel(b) && [b.chapterBn, b.chapterEn ?? ""].some((c) => c && (quoted.includes(fold(c)) || (nameOf(c).length > 8 && quoted.includes(fold(nameOf(c)))))));
  if (named.length) pool = named.filter((b) => b.chapterId === named[0].chapterId);
  else if (w.chapter !== null) {
    const subject = w.subject ?? (w.rest ? null : (o.here?.subject ?? null));
    if (!subject) return null;
    pool = bank.filter((b) => inLevel(b) && b.subject === subject && chapterNo(b) === w.chapter);
  } else if (w.rest) {
    // A topic in words: only when a lesson of that subject was found for it.
    if (!o.here?.chapter || (w.subject && w.subject !== o.here.subject) || (level && level !== o.here.level)) return null;
    pool = bank.filter((b) => b.level === o.here!.level && b.subject === o.here!.subject && chapterNo(b) === o.here!.chapter);
  } else if (w.subject) pool = bank.filter((b) => inLevel(b) && b.subject === w.subject);
  else if (level) return { which: offers(bank.filter(inLevel), o.lang) };
  else if (o.here) pool = bank.filter((b) => b.level === o.here!.level && b.subject === o.here!.subject && (o.here!.chapter === null || chapterNo(b) === o.here!.chapter));
  else return { which: offers(bank.filter((b) => b.level === o.myLevel), o.lang, bank) };

  // One subject of one class: theirs first, else the one with most questions.
  const groups = new Map<string, BankTopic[]>();
  for (const b of pool) (groups.get(`${b.subjectId}|${b.lang}`) ?? groups.set(`${b.subjectId}|${b.lang}`, []).get(`${b.subjectId}|${b.lang}`)!).push(b);
  const sum = (l: BankTopic[]) => l.reduce((n, b) => n + b.n, 0);
  const best = [...groups.values()]
    .filter((l) => sum(l) >= QUIZ_MIN)
    .sort((a, b) => Number(b[0].level === o.myLevel) - Number(a[0].level === o.myLevel) || Number(b[0].lang === o.lang) - Number(a[0].lang === o.lang) || sum(b) - sum(a))[0];
  if (!best) return null;
  const first = best[0];
  const chapters = [...new Set(best.map((b) => b.chapterId))];
  const one = chapters.length === 1 ? chapters[0] : null;
  return { part: { kind: "quiz", title: titleOf(first, !!one, o.lang), subjectId: first.subjectId, chapterIds: one ? [one] : [], count: Math.min(count, sum(best)), locale: first.lang } };
}

/** A topic as somebody would ask for it: "আইসিটি অধ্যায় ৩". */
export const askOf = (b: BankTopic, lang: Lang) => {
  const no = b.chapterId ? chapterNo(b) : NaN;
  if (Number.isNaN(no)) return titleOf(b, true, lang);
  const subject = titleOf({ ...b, levelBn: "", levelEn: "" }, false, lang).trim();
  return lang === "bn" ? `${subject} অধ্যায় ${no.toLocaleString("bn-BD")}` : `${subject} chapter ${no}`;
};
export function titleOf(b: BankTopic, chapter: boolean, lang: Lang): string {
  const [level, subject, ch] = lang === "bn" ? [b.levelBn, b.subjectBn, b.chapterBn] : [b.levelEn || b.levelBn, b.subjectEn || b.subjectBn, b.chapterEn || b.chapterBn];
  return `${level} ${b.subject === "ict" ? (lang === "bn" ? "আইসিটি" : "ICT") : subject}${chapter && ch ? `, ${ch}` : ""}`;
}
/** A few topics with enough questions, of their class or else the biggest. */
function offers(mine: BankTopic[], lang: Lang, all: BankTopic[] = []): BankTopic[] {
  const big = (l: BankTopic[]) => l.filter((b) => b.n >= QUIZ_N && b.lang === lang);
  const own = big(mine);
  return (own.length ? own : big(all.length ? all : mine).sort((a, b) => b.n - a.n)).slice(0, 4);
}
