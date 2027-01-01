import { boardLabel } from "@/lib/exam/boards";

/*
 * Which real creative papers there are and where their questions stand. Apart from ./content/exam-source.ts, which words what marks are given for:
 * the site's own code reads this file, and a course's texts may not come along (docs/COURSE_FILES.md).
 */
const digits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

/** Board of an address: the board's own number stands before the question's ("cq3-53": Dhaka, question 3). */
export const BOARD_NO = { dhaka: 5, rajshahi: 6, cumilla: 7, jashore: 8 } as const;
/** The address of a real paper's question. */
export const boardSlugOf = (board: keyof typeof BOARD_NO, chapter: number, n: number) => `cq${chapter}-${BOARD_NO[board]}${n}`;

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

/** Chapters of the eight creative questions of our own model papers (content/ict/cq-models/m1.txt and on), in the paper's order. */
const MODELS = [
  [1, 2, 3, 3, 4, 5, 5, 6],
  [1, 2, 3, 3, 4, 4, 5, 6],
  [1, 2, 3, 3, 4, 5, 5, 6],
  [1, 1, 2, 3, 3, 4, 5, 6],
  [1, 2, 3, 3, 4, 5, 5, 6],
];
export const MODEL_COUNT = MODELS.length;
/** Our practice questions are 01 to 12 of a chapter, those of the models 21 and on, of the checks 41 and on, the boards' 51 and on. */
export const checkIdOf = (k: number) => String(40 + k);
export function modelCqs() {
  const seen: Record<number, number> = {};
  return MODELS.map((m) => m.map((chapter) => ({ chapter, id: String(20 + (seen[chapter] = (seen[chapter] ?? 0) + 1)) })));
}
const two = (n: number) => String(n).padStart(2, "0");
export const paperMcqSlug = (n: number) => `mcqpaper-${two(n)}`;
export const practicalSlug = (n: number) => `practical-${two(n)}`;
/** The papers of our models: creative questions, MCQ, both, and a practical. */
export const MODEL_CQ = modelCqs().map((m) => m.map((q) => `cq${q.chapter}-${q.id}`));
export const MODEL_MCQ = MODELS.map((_, i) => [paperMcqSlug(i + 1)]);
export const MODEL_WHOLE = MODELS.map((_, i) => [...MODEL_MCQ[i], ...MODEL_CQ[i]]);
export const MODEL_PRACTICAL = MODELS.map((_, i) => [practicalSlug(i + 1)]);
/** What a chapter's check is made of: 15 MCQs and one whole creative question. */
export const CHECK_ITEMS = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [n, [`mcq${n}`, `cq${n}`]]));
