/*
 * The courses whose lessons live in code and that share one player (components/course-kit): what differs
 * between them, as plain values. Safe for the browser: no lesson text here. A new course needs a row here,
 * its content (lib/course-kit/content.ts) and its thin route files.
 */
export type KitId = "ict" | "eng2" | "eng1";

/** A course in more than one part ("the book" and "the exam's questions"): each part counts its units from 1. */
export type KitPart = {
  id: string;
  /** The numbers of its units, first and last. */
  from: number;
  to: number;
  /** `unit`: what one unit of it is called. */
  bn: { title: string; short: string; text: string; unit: string };
  en: { title: string; short: string; text: string; unit: string };
  /** Has a page of its own under the course ("/book") and a place in the bottom bar. */
  page?: true;
};

export type Kit = {
  id: KitId;
  /** The player's home under the language ("/ict"). */
  path: string;
  /** The course page: /courses/<slug>. */
  slug: string;
  /** Where the browser sends progress, settings and searches. */
  api: string;
  /** The start of this browser's own keys ("nd.ict.prefs"). */
  store: string;
  /** Lesson keys start with it and the unit's number: "ch3/conversion", "m5/tense-signals". */
  unit: string;
  /** The number of the first unit. */
  first: number;
  /** The units' addresses, in order. */
  units: readonly string[];
  /** The subject it teaches, by its address in the syllabus. */
  subject: string;
  /** Its subject in the question bank (the levels' and subjects' addresses), for timed tests inside the course. */
  bank?: { level: string; subject: string };
  /** In the order they are shown. */
  parts?: readonly KitPart[];
  /** Exam years whose book has another order: the units' numbers in that year's order (units not named keep their place after them). The first is what a new learner gets. */
  batches?: readonly { id: string; order: readonly number[] }[];
};

export const KITS: Record<KitId, Kit> = {
  ict: {
    id: "ict",
    path: "/ict",
    subject: "ict",
    slug: "hsc-ict",
    api: "/api/ict",
    store: "nd.ict",
    unit: "ch",
    first: 1,
    units: ["ict-world-bangladesh", "communication-networking", "number-system-digital-device", "web-design-html", "programming-language", "database-management"],
    bank: { level: "hsc", subject: "ict" },
  },
  eng2: {
    id: "eng2",
    path: "/english-2nd",
    subject: "english",
    slug: "hsc-english-2nd",
    api: "/api/course/eng2",
    store: "nd.eng2",
    unit: "m",
    first: 0,
    units: [
      "foundation",
      "articles",
      "prepositions",
      "special-uses",
      "completing-sentences",
      "right-form-of-verbs",
      "changing-sentences",
      "narration",
      "pronoun-reference",
      "modifiers",
      "connectors",
      "synonyms-antonyms",
      "punctuation",
      "formal-letter-email",
      "report",
      "paragraph",
      "composition",
      "exam-strategy",
    ],
  },
  eng1: {
    id: "eng1",
    path: "/english-1st",
    subject: "english",
    slug: "hsc-english-1st",
    api: "/api/course/eng1",
    store: "nd.eng1",
    unit: "u",
    first: 0,
    units: [
      "foundation",
      "mcq-short-questions",
      "information-transfer",
      "summary",
      "cloze-with-clues",
      "cloze-without-clues",
      "rearranging",
      "paragraph",
      "completing-story",
      "informal-letter-email",
      "graph-chart",
      "theme",
      "exam-strategy",
      "education-and-life",
      "art-and-craft",
      "myths-and-literature",
      "history",
      "human-rights",
      "dreams",
      "youthful-achievers",
      "relationships",
      "adolescence",
      "lifestyle",
      "peace-and-conflict",
      "environment-and-nature",
      "reading-for-pleasure",
    ],
    parts: [
      {
        id: "book",
        from: 13,
        to: 25,
        bn: { title: "বইয়ের পাঠ", short: "বই", text: "English For Today-র প্রতিটি পাঠ: মূল কথা, অনুচ্ছেদ ধরে ব্যাখ্যা, শব্দ আর অনুশীলন।", unit: "ইউনিট" },
        en: { title: "The book", short: "Book", text: "Every lesson of English For Today: the main idea, paragraph by paragraph, words and practice.", unit: "Unit" },
        page: true,
      },
      // Alone, so that the exam's modules carry the numbers of the paper's questions.
      {
        id: "base",
        from: 0,
        to: 0,
        bn: { title: "ভিত্তি", short: "ভিত্তি", text: "ইংরেজি কঠিন লাগলে আগে এটি। passage পড়া আর ছোট শুদ্ধ বাক্য লেখা।", unit: "অধ্যায়" },
        en: { title: "Foundation", short: "Basics", text: "Start here if English feels hard: reading a passage and writing short correct sentences.", unit: "Chapter" },
      },
      {
        id: "exam",
        from: 1,
        to: 12,
        bn: { title: "পরীক্ষার প্রশ্ন", short: "প্রশ্ন", text: "বোর্ডের ১১টি প্রশ্নের প্রতিটির আলাদা অধ্যায়, সাথে পরীক্ষার কৌশল।", unit: "অধ্যায়" },
        en: { title: "Exam questions", short: "Questions", text: "A chapter for each of the board's 11 questions, and exam strategy.", unit: "Chapter" },
      },
    ],
    // English For Today, revised editions (docs/ENGLISH1.md): the same lessons, the units in another order.
    batches: [
      { id: "2027", order: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] },
      { id: "2028", order: [15, 13, 14, 16, 17, 18, 19, 20, 21, 22, 24, 23] },
    ],
  },
};
export const KIT_LIST = Object.values(KITS);

export const isKitId = (x: string): x is KitId => Object.hasOwn(KITS, x);
/** What a built-in course teaches, by its id in the courses table. */
export const kitSubject = (id: string | null | undefined): string | null => (id && isKitId(id) ? KITS[id].subject : null);

/** Pages of a course that are not a unit. */
export const KIT_ROOTS = ["lab", "code", "studio", "challenges", "tests", "progress", "plan", "book"];

/** The address inside the course, in parts: "/bn/ict/web-design-html/tables" gives ["web-design-html", "tables"]; null outside it. */
export function insideKit(kit: Kit, path: string): string[] | null {
  const p = path.replace(/^\/(bn|en)(?=\/|$)/, "");
  if (p !== kit.path && !p.startsWith(`${kit.path}/`)) return null;
  return p.slice(kit.path.length).split("/").filter(Boolean);
}

const KEY = /^([a-z]+)(\d{1,2})\/([a-z0-9-]{2,60})$/;

/** A lesson's or check's key, taken apart; null when no course has such a unit. */
export function readKey(key: string | null | undefined): { kit: Kit; n: number; unitSlug: string; lesson: string } | null {
  const m = key?.match(KEY);
  const kit = m && KIT_LIST.find((k) => k.unit === m[1]);
  const unitSlug = m && kit ? kit.units[Number(m[2]) - kit.first] : undefined;
  return m && kit && unitSlug ? { kit, n: Number(m[2]), unitSlug, lesson: m[3] } : null;
}

/** A course row's key: its lesson page. A lesson that was renamed keeps its old address, which redirects. */
export function lessonPathOf(rowKey: string | null): string {
  const k = readKey(rowKey);
  return k ? `${k.kit.path}/${k.unitSlug}/${k.lesson}` : KITS.ict.path;
}

/** Does this key belong to this course? */
export const keyOfKit = (kit: Kit, key: string) => readKey(key)?.kit.id === kit.id;
