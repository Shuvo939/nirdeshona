import { boardLabel } from "@/lib/exam/boards";
import type { PartPoint, PartsSource, PartTool } from "@/lib/course-kit/parts-set";
import type { SetItem, SetUse } from "@/lib/course-kit/sets";

import type { SourceCq } from "../cq-source";
import { MODEL_COUNT, checkIdOf, modelCqs, practicalSlug } from "../exam-papers";

/*
 * The creative questions of HSC ICT as questions of its exam centre (docs/EXAMS.md, part 4). They are written once, in content/ict/cq and
 * content/ict/board-cq; here each gets its address, the things its parts are best answered with, and what its marks are given for.
 */
export const CHAPTERS = [1, 2, 3, 4, 5, 6] as const;
export const LABELS = ["ক", "খ", "গ", "ঘ"];

/** Creative questions of a chapter: 10 marks each; the board gives 155 minutes for 50. */
export const cqItem = (n: number): SetItem => ({ id: `cq${n}`, module: n, name: "সৃজনশীল প্রশ্ন", each: 10, minutes: 31, worth: 10, pace: 3.1, parts: true });

/** The MCQ part of a chapter's check: 15 marks, a minute each, as in the board's paper. */
export const mcqItem = (n: number): SetItem => ({ id: `mcq${n}`, module: n, name: "বহুনির্বাচনি প্রশ্ন", each: 1, worth: 15, pace: 1, mcq: true, checkOnly: true });
/** The MCQ part of a whole paper, and a practical: for the model tests. */
export const PAPER_MCQ: SetItem = { id: "mcqpaper", module: 1, name: "বহুনির্বাচনি প্রশ্ন", each: 1, worth: 25, pace: 1, mcq: true };
export const PRACTICAL: SetItem = { id: "practical", module: 5, name: "ব্যবহারিক", each: 25, worth: 25, pace: 3.6, parts: true };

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

export const ownId = (n: number) => two(n);

/** Questions of our five model papers, each with its place in its chapter, and two a chapter for the checks: in no list of practice. */
export function keptCqs(models: SourceCq[][], checks: SourceCq[]): IctSet[] {
  const places = modelCqs();
  if (models.length !== MODEL_COUNT) throw new Error(`${models.length} model papers, expected ${MODEL_COUNT}`);
  const model = models.flatMap((m, i) => {
    if (m.map((q) => q.chapter).join() !== places[i].map((p) => p.chapter).join()) throw new Error(`Model ${i + 1}: its chapters are not those of exam-papers.ts`);
    return m.map((q, k) => cqSet(q, places[i][k].id, 3, "model"));
  });
  const seen: Record<number, number> = {};
  return [...model, ...checks.map((q) => cqSet(q, checkIdOf((seen[q.chapter] = (seen[q.chapter] ?? 0) + 1)), 2, "check"))];
}

/** A practical: four parts, each with its marks' points written out ("+ 2 …" at the top of its answer). */
export function practicalSet(q: SourceCq): IctSet {
  const slug = practicalSlug(q.n);
  const parts = q.answers!.map((a) => {
    const lines = a.split("\n");
    const points = lines.flatMap((l) => ((m) => (m ? [{ t: m[2], m: Number(m[1]) }] : []))(/^\+ (\d+) (.+)$/.exec(l)));
    const model = lines.filter((l) => !/^\+ \d+ /.test(l)).join("\n").trim();
    return { points, model };
  });
  return {
    slug,
    key: `set${q.chapter}/${slug}`,
    title: q.topic,
    level: 3,
    use: "model",
    source: {
      id: slug,
      title: q.topic,
      level: 3,
      stem: q.stem,
      tasks: parts.map(({ points, model }, k) => {
        const lang = k === 1 ? /```(c|html|sql)\n/.exec(model)?.[1] : undefined;
        return { label: LABELS[k], q: q.parts[k], marks: points.reduce((n, p) => n + p.m, 0), ...(lang ? { tools: [lang as PartTool] } : {}), model, points };
      }),
    },
  };
}
