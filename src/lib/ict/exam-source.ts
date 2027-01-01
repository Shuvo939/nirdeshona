import { boardLabel } from "@/lib/exam/boards";
import type { PartPoint, PartsSource, PartTool } from "@/lib/course-kit/parts-set";
import type { SetItem, SetUse } from "@/lib/course-kit/sets";

import type { SourceCq } from "./cq-source";

/*
 * The creative questions of HSC ICT as questions of its exam centre (docs/EXAMS.md, part 4). They are written once, in content/ict/cq and
 * content/ict/board-cq; here each gets its address, the things its parts are best answered with, and what its marks are given for.
 */
export const CHAPTERS = [1, 2, 3, 4, 5, 6] as const;
/** Board of an address: the board's own number stands before the question's ("cq3-53": Dhaka, question 3). */
export const BOARD_NO = { dhaka: 5, rajshahi: 6, cumilla: 7, jashore: 8 } as const;
export const LABELS = ["ক", "খ", "গ", "ঘ"];

/** Creative questions of a chapter: 10 marks each; the board gives 155 minutes for 50. */
export const cqItem = (n: number): SetItem => ({ id: `cq${n}`, module: n, name: "সৃজনশীল প্রশ্ন", each: 10, minutes: 31, worth: 10, pace: 3.1, parts: true });

/** What a part is best answered with. Only গ and ঘ: the first two are a line or two of words. */
export function toolsOf(chapter: number, k: number, q: string, model: string): PartTool[] {
  if (k < 2) return [];
  const out = new Set<PartTool>();
  for (const [, lang] of model.matchAll(/^```(c|html|sql)\s*$/gm)) out.add(lang as PartTool);
  if (chapter === 3) {
    if (/সত্যক|রূপান্তর|পরিপূরক|যোগফল|পার্থক্য|বিয়োগ|বাইনারি|অক্টাল|হেক্সা|দশমিক|সমান/.test(q)) out.add("table");
    if (/বর্তনী|সার্কিট|গেইট|গেট|বাস্তবায়ন|সরল/.test(q)) out.add("circuit");
  }
  return [...out];
}

const pt = (...t: string[]): PartPoint[] => t.map((x) => ({ t: x, m: 1 }));
const DRAW = /অঙ্কন|আঁকো|চিত্রসহ|প্রবাহচিত্র|ফ্লোচার্ট|কাঠামো/;
/** What the marks of a part are given for: one for ক, two for খ, three for গ, four for ঘ. */
export function pointsOf(k: number, q: string, tools: PartTool[]): PartPoint[] {
  if (k === 0) return pt("সঠিক সংজ্ঞা বা উত্তর");
  if (k === 1) return pt("মূল কথাটি সঠিক", "কারণ বা উদাহরণ দিয়ে বোঝানো");
  const last = "উদ্দীপকের সঙ্গে মিলিয়ে সঠিক সিদ্ধান্ত";
  const own: Partial<Record<PartTool, [string, string, string]>> = {
    c: ["হেডার, main() আর চলকের ঘোষণা ঠিক", "মূল অংশ (শর্ত, লুপ বা হিসাব) ঠিক", "যা চাওয়া হয়েছে ঠিক সেই আউটপুট আসে"],
    html: ["ট্যাগগুলো ঠিকভাবে শুরু ও শেষ করা", "দরকারি ট্যাগ ও অ্যাট্রিবিউট ঠিক", "উদ্দীপকের লেখা ও সাজানো হুবহু"],
    sql: ["সঠিক কমান্ড বাছা", "টেবিল ও ফিল্ডের নাম আর শর্ত ঠিক", "কোয়েরির ফল বা কাজ বুঝিয়ে লেখা"],
  };
  const code = (["c", "html", "sql"] as const).find((t) => tools.includes(t));
  const sums = /রূপান্তর|পরিপূরক|যোগফল|পার্থক্য|মোট কত|নির্ণয় কর/.test(q) && tools.includes("table");
  const three = code
    ? own[code]!
    : sums
      ? (["সঠিক পদ্ধতি বাছা", "প্রতিটি ধাপ দেখানো", "সঠিক ফল, ভিত্তিসহ লেখা"] as const)
      : tools.includes("circuit") || tools.includes("table")
        ? (["সঠিক সমীকরণ বা সূত্র", "সত্যক সারণি, ধাপ বা বর্তনী ঠিক", "ফল মিলিয়ে দেখানো"] as const)
        : DRAW.test(q)
          ? (["বিষয়টি সঠিকভাবে চেনা", "চিত্র বা ধাপ ঠিক (চিত্রের বদলে পরিষ্কার বর্ণনাও চলবে)", "উদ্দীপকের সঙ্গে মিলিয়ে ব্যাখ্যা"] as const)
          : k === 2
            ? (["উদ্দীপকের বিষয়টি সঠিকভাবে চেনা", "কীভাবে কাজ করে বা কী দিয়ে গড়া, তার সঠিক বর্ণনা", "উদ্দীপকের ঘটনার সঙ্গে মিলিয়ে দেখানো"] as const)
            : (["উদ্দীপকের বিষয়টি চিনে নিজের অবস্থান বলা", "পক্ষে সঠিক তথ্য ও যুক্তি", "তুলনা, সীমাবদ্ধতা বা উদাহরণ দিয়ে বিশ্লেষণ"] as const);
  return pt(...three, ...(k === 3 ? [last] : []));
}

export type IctSet = { slug: string; key: string; title: string; level: 1 | 2 | 3; use?: SetUse; source: PartsSource };

const two = (n: number) => String(n).padStart(2, "0");
const digits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

/** One creative question as a set of its chapter's item. `id`: its number in the address. */
export function cqSet(q: SourceCq, id: string, level: 1 | 2 | 3, use?: SetUse): IctSet {
  const slug = `cq${q.chapter}-${id}`;
  const title = q.board ? `${boardLabel(q.board.name, "bn")} ${digits(q.board.year)}: ${q.topic}` : q.topic;
  return {
    slug,
    key: `set${q.chapter}/${slug}`,
    title,
    level,
    ...(use ? { use } : {}),
    source: {
      id: slug,
      title,
      level,
      stem: q.stem,
      ...(q.board ? { board: q.board } : {}),
      tasks: q.parts.map((text, k) => {
        const tools = toolsOf(q.chapter, k, text, q.answers![k]);
        return { label: LABELS[k], q: text, marks: k + 1, ...(tools.length ? { tools } : {}), model: q.answers![k], points: pointsOf(k, text, tools) };
      }),
    },
  };
}

/** The address of a real paper's question. */
export const boardSlugOf = (board: keyof typeof BOARD_NO, chapter: number, n: number) => `cq${chapter}-${BOARD_NO[board]}${n}`;
export const ownId = (n: number) => two(n);

/** The real papers as they were set: each question's chapter, in the paper's order. */
const PAPERS: { board: keyof typeof BOARD_NO; year: number; of: [n: number, chapter: number][] }[] = [
  { board: "dhaka", year: 2019, of: [[1, 1], [2, 2], [3, 3], [4, 3], [5, 4], [6, 5], [7, 5], [8, 6]] },
  { board: "rajshahi", year: 2019, of: [[1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [6, 4], [7, 5], [8, 6]] },
  { board: "cumilla", year: 2019, of: [[1, 1], [3, 3], [4, 4], [5, 5], [6, 6], [7, 3], [8, 2]] },
  { board: "jashore", year: 2019, of: [[1, 1], [2, 2], [4, 3], [5, 4], [6, 5], [7, 5], [8, 6]] },
];
export const BOARD_PAPERS = PAPERS.map(({ board, year, of }) => ({
  sets: of.map(([n, chapter]) => boardSlugOf(board, chapter, n)),
  bn: `${boardLabel(board, "bn")} ${digits(year)}`,
  en: `${boardLabel(board, "en")} ${year}`,
}));
