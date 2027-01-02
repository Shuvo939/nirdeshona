import { insideKit, KIT_LIST, KITS, type KitId } from "@/lib/course-kit/kit";

import { localiseLinks, type Lang } from "./agent-core";

/*
 * How a paper's marks are shared out, and how many of each question come: among the most asked things of all, and known
 * here to the last mark, so no AI and no login for it. The numbers are the courses' own (marks.test.ts holds them to
 * the kits' marks). Pure: no database, no question of any set in it.
 */
type Two = { bn: string; en: string };
export type MarkRow = { /** The chapter in the kit it is taught in. */ unit?: number; re: RegExp; name: Two; marks: number; how: Two };
type Paper = { title: Two; time: Two; parts: { name: Two; re: RegExp; rows: MarkRow[] }[] };

const row = (unit: number | undefined, re: RegExp, name: string | Two, marks: number, bn: string, en: string): MarkRow => ({ unit, re, name: typeof name === "string" ? { bn: name, en: name } : name, marks, how: { bn, en } });
const TEN = ["১০টি, প্রতিটি ০.৫", "10 of 0.5 each"] as const, FIVE = ["৫টি, প্রতিটি ১", "5 of 1 each"] as const;

export const PAPERS: Record<KitId, Paper> = {
  ict: {
    title: { bn: "HSC ICT", en: "HSC ICT" },
    time: { bn: "MCQ ২৫ মিনিট, সৃজনশীল ২ ঘণ্টা ৩৫ মিনিট", en: "MCQ 25 minutes, creative 2 hours 35 minutes" },
    parts: [
      {
        name: { bn: "মোট", en: "Total" }, re: /(?!)/,
        rows: [
          row(undefined, /\bmcq\b|বহুনির্বাচনি|নৈর্ব্যক্তিক|এমসিকিউ/, "MCQ", 25, "২৫টি, প্রতিটি ১", "25 of 1 each"),
          row(undefined, /\b(?:cq|creative|written)\b|সৃজনশীল|লিখিত|সিকিউ/, { bn: "সৃজনশীল", en: "Creative" }, 50, "৮টির মধ্যে যেকোনো ৫টি, প্রতিটি ১০ (ক ১, খ ২, গ ৩, ঘ ৪)", "any 5 of 8, 10 each (a 1, b 2, c 3, d 4)"),
          row(undefined, /\bpractical\b|ব্যবহারিক|প্র্যাকটিক্যাল/, { bn: "ব্যবহারিক", en: "Practical" }, 25, "আলাদা পরীক্ষা", "an exam of its own"),
        ],
      },
    ],
  },
  eng2: {
    title: { bn: "HSC English 2nd Paper", en: "HSC English 2nd Paper" },
    time: { bn: "৩ ঘণ্টা", en: "3 hours" },
    parts: [
      {
        name: { bn: "Grammar", en: "Grammar" }, re: /\bgrammar\b|গ্রামার|ব্যাকরণ/,
        rows: [
          row(1, /\barticles?\b|আর্টিকেল/, "Article", 5, ...TEN),
          row(2, /\bprepositions?\b|প্রিপজিশন/, "Preposition", 5, ...TEN),
          row(3, /\bspecial uses?\b|\bphrases?\b/, "Special uses", 5, ...TEN),
          row(4, /\bcomplet(?:e|ing) sentences?\b/, "Completing sentences", 5, ...TEN),
          row(5, /\bverbs?\b/, "Right form of verbs", 5, ...TEN),
          row(6, /\b(?:chang(?:e|ing)|transformation)\b/, "Changing sentences", 5, ...FIVE),
          row(7, /\bnarration\b|ন্যারেশন/, "Narration", 5, "পুরো একটি অনুচ্ছেদ", "one whole passage"),
          row(8, /\bpronouns?\b/, "Pronoun reference", 5, ...FIVE),
          row(9, /\bmodifiers?\b/, "Modifier", 5, ...TEN),
          row(10, /\b(?:connectors?|linkers?)\b/, "Connector", 5, ...TEN),
          row(11, /\b(?:synonyms?|antonyms?)\b/, "Synonym and antonym", 5, ...TEN),
          row(12, /\bpunctuations?\b/, "Punctuation", 5, "১০টি ভুল, প্রতিটি ০.৫", "10 errors of 0.5 each"),
        ],
      },
      {
        name: { bn: "লেখা", en: "Writing" }, re: /\b(?:writing|composition part)\b|রাইটিং|লেখার অংশ/,
        rows: [
          row(13, /\b(?:applications?|letters?|e-?mails?)\b|দরখাস্ত|চিঠি/, "Formal letter / e-mail", 8, "১টি", "one"),
          row(14, /\breports?\b/, "Report", 8, "১টি", "one"),
          row(15, /\bparagraphs?\b|প্যারাগ্রাফ/, "Paragraph", 10, "১টি", "one"),
          row(16, /\b(?:compositions?|essays?)\b|রচনা/, "Composition", 14, "১টি", "one"),
        ],
      },
    ],
  },
  eng1: {
    title: { bn: "HSC English 1st Paper", en: "HSC English 1st Paper" },
    time: { bn: "৩ ঘণ্টা", en: "3 hours" },
    parts: [
      {
        name: { bn: "Reading", en: "Reading" }, re: /\breading\b|রিডিং/,
        rows: [
          row(1, /\b(?:mcq|passage|short questions?|seen)\b/, { bn: "Passage: MCQ ও ছোট প্রশ্ন", en: "Passage: MCQ and short questions" }, 15, "MCQ ৫টি × ১, ছোট প্রশ্ন ৫টি × ২", "MCQ 5 × 1, short questions 5 × 2"),
          row(2, /\b(?:flow ?charts?|information transfer)\b/, "Flow chart / information transfer", 10, "যেকোনো একটি ধরন আসে", "one of the two comes"),
          row(3, /\bsummar(?:y|ies|ising|izing)\b|সারাংশ/, "Summary", 10, "১টি", "one"),
          row(4, /\bwith clues?\b/, "Cloze test with clues", 5, ...TEN),
          row(5, /\bwithout clues?\b|\bcloze\b/, "Cloze test without clues", 10, "১০টি, প্রতিটি ১", "10 of 1 each"),
          row(6, /\brearrang/, "Rearranging", 10, "১০টি, প্রতিটি ১", "10 of 1 each"),
        ],
      },
      {
        name: { bn: "Writing", en: "Writing" }, re: /\bwriting\b|রাইটিং/,
        rows: [
          row(7, /\bparagraphs?\b|প্যারাগ্রাফ/, "Paragraph", 10, "১টি", "one"),
          row(8, /\bstor(?:y|ies)\b|গল্প/, "Completing a story", 7, "১টি", "one"),
          row(9, /\b(?:letters?|e-?mails?)\b|চিঠি/, "Informal letter / e-mail", 5, "১টি", "one"),
          row(10, /\b(?:graphs?|charts?)\b|গ্রাফ/, "Graph / chart", 10, "১টি", "one"),
          row(11, /\b(?:themes?|appreciat\w*|poems?)\b|কবিতা/, "Theme", 8, "১টি", "one"),
        ],
      },
    ],
  },
};

/** The whole table is asked for. */
const TABLE = /মান ?ব(?:ণ্|ন্)টন|ন(?:ম্ব|ম্বা)র ?ব(?:ণ্|ন্)টন|প্রশ্ন ?কাঠামো|\b(?:marks?|number) ?(?:distribution|division|breakdown)\b|\bdistribution of marks\b|\b(?:question|exam) pattern\b|\bman ?bonton\b/;
/** How much or how many. */
const HOW_MUCH = /(?:কত|কয়)\s*(?:টি|টা|খানা)?\s*(?:নম্বর|নাম্বার|মার্ক|প্রশ্ন|করে|থাকে|আসে|লিখ|দিতে|উত্তর)|(?:নম্বর|নাম্বার|মার্কস?)\s*কত|কয়(?:টি|টা)|কতগুলো|\bhow (?:many|much)\b|\b(?:koyta|koyti|koto (?:number|mark\w*))\b/;
const EXAM = /আসে|আসবে|থাকে|থাকবে|লিখ|উত্তর|নম্বর|নাম্বার|মার্ক|পরীক্ষা|প্রশ্ন|\b(?:marks?|questions?|answer|exam|paper|come|number|ase|likhte)\b/;
/** Another class or exam, one's own marks, or the site's own numbers: not this. */
const OTHER = /\b(?:ssc|jsc|psc|admission|ielts|bcs|class (?:[1-9]|10))\b|এসএসসি|নবম|দশম|ভর্তি পরীক্ষা|আমি|আমার|পেয়েছি|পেলাম|\b(?:my|mine|did i|i got)\b|কোর্সে|লেসন|পাঠ |অধ্যায়ে|\b(?:course|lessons?|chapters?)\b/;
const ICT = /\bict\b|আইসিটি|তথ্য ও যোগাযোগ/;
const ENGLISH = /\benglish\b|ইংরেজি|ইংলিশ/;
const SECOND = /\b(?:2nd|second)\b|(?:২য়|২য়|দ্বিতীয়|দ্বিতীয়)/, FIRST = /\b(?:1st|first)\b|১ম|প্রথম/;

/** The course a page belongs to (an address with its language). */
export const kitOfPath = (path: string | null | undefined): KitId | null => {
  return KIT_LIST.find((k) => insideKit(k, path ?? ""))?.id ?? null;
};

export type MarksReply = { text: string; suggestions: string[]; kit: KitId };

/** `here`: the course they stand in, for a question that doesn't name its paper. Null = not about a paper's marks. */
export function marksReply(message: string, here: KitId | null, lang: Lang): MarksReply | null {
  if (message.length > 160) return null;
  const q = message.normalize("NFC").toLowerCase().replace(/[?？!।,()-]+/g, " ").replace(/\s+/g, " ").trim();
  const table = TABLE.test(q);
  if (OTHER.test(q) || (!table && !(HOW_MUCH.test(q) && EXAM.test(q)))) return null;
  const named: KitId | null = ICT.test(q) ? "ict" : SECOND.test(q) && (ENGLISH.test(q) || here?.startsWith("eng")) ? "eng2" : FIRST.test(q) && (ENGLISH.test(q) || here?.startsWith("eng")) ? "eng1" : null;
  const kit = named ?? here;
  if (!kit || (!named && ENGLISH.test(q) && !here?.startsWith("eng"))) return null;
  const paper = PAPERS[kit];
  const say = (r: MarkRow) => `**${r.name[lang]}:** ${num(r.marks, lang)}${lang === "bn" ? " নম্বর" : " marks"} (${r.how[lang]})`;
  const item = paper.parts.flatMap((p) => p.rows).find((r) => r.re.test(q));
  const part = paper.parts.find((p) => p.re.test(q));
  // A question about something this paper doesn't name ("database থেকে কয়টা আসে") isn't ours.
  if (!table && !item && !part) return null;
  const whole = lang === "bn" ? `${paper.title.bn}-এর পুরো মানবণ্টন` : `Full mark distribution of ${paper.title.en}`;
  if (item) return { text: say(item), suggestions: [whole], kit };
  const parts = part ? [part] : paper.parts;
  const text = parts.map((p) => {
    const sum = num(p.rows.reduce((n, r) => n + r.marks, 0), lang);
    return `**${p.name[lang]}: ${sum}**\n${p.rows.map((r) => `- ${r.name[lang]}: ${num(r.marks, lang)} (${r.how[lang]})`).join("\n")}`;
  }).join("\n\n");
  const head = part ? "" : lang === "bn" ? `${paper.title.bn}: ১০০ নম্বর। সময়: ${paper.time.bn}।\n\n` : `${paper.title.en}: 100 marks. Time: ${paper.time.en}.\n\n`;
  return { text: `${head}${text}\n\n${localiseLinks(lang === "bn" ? `[মডেল টেস্ট দেখো](${KITS[kit].path}/tests)` : `[See the model tests](${KITS[kit].path}/tests)`, lang)}`, suggestions: part ? [whole] : [], kit };
}

/** The reply as Disha says it. */
export const fromMarks = (r: MarksReply) => ({ text: r.text, suggestions: r.suggestions, source: "kb" as const });

const num = (n: number, lang: Lang) => (lang === "bn" ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]!) : String(n));
