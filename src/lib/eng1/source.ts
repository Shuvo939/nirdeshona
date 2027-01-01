import { openOrder, type OrderSource } from "@/lib/course-kit/order-set";
import { readPaper, type ReadSource } from "@/lib/course-kit/read-set";
import type { SetItem, SetPaper } from "@/lib/course-kit/sets";
import type { WriteTopic } from "@/lib/course-kit/write";
import { openSet, type SetSource } from "@/lib/eng2/set-text";
import type { Chapter } from "@/lib/ict/types";

import { UNITS } from "./content";
import { ORDER_STORIES } from "./content/order-stories";
import { ORDER_TOPICS } from "./content/order-topics";
import { CLOZE, CLOZE_M } from "./content/sets/cloze";
import { CLUES, CLUES_M } from "./content/sets/clues";
import { GRAPHS, GRAPHS_M } from "./content/sets/graphs";
import { LETTERS, LETTERS_M } from "./content/sets/letters";
import { ORDER_MODELS } from "./content/sets/order-models";
import { PARAGRAPHS, PARAGRAPHS_M } from "./content/sets/paragraphs";
import { QUESTIONS_A } from "./content/sets/questions-a";
import { QUESTIONS_B } from "./content/sets/questions-b";
import { QUESTIONS_M } from "./content/sets/questions-m";
import { QUESTIONS_UNITS_A } from "./content/sets/questions-units-a";
import { QUESTIONS_UNITS_B } from "./content/sets/questions-units-b";
import { STORIES, STORIES_M } from "./content/sets/stories";
import { SUMMARIES, SUMMARIES_M } from "./content/sets/summaries";
import { THEMES, THEMES_M } from "./content/sets/themes";
import { TRANSFER, TRANSFER_M } from "./content/sets/transfer-a";

/*
 * The texts of HSC English 1st Paper: what its files are made from (scripts/courses/build.ts). Never imported by the site itself:
 * a page or an API reads the files (lib/course-kit/file-course.ts), and lib/course-kit/files.test.ts fails otherwise.
 */
export const ENG1_UNITS: Chapter[] = UNITS;

/** A passage with gaps; question 4 has its box of words too. */
export type GapSource = SetSource & { box?: string[] };
type Of<K extends string, S> = { shape: K; item: SetItem; sets: S[]; /** Only the model tests use them: nobody has met them before. */ models: S[]; /** Kept for the checks of other units: what those ask. */ units?: { unit: number; s: S }[] };
export type Eng1Item = Of<"read", ReadSource> | Of<"gaps", GapSource> | Of<"order", OrderSource> | Of<"write", WriteTopic>;

/** The checks of the book's units (13 to 25) ask question 1 on a new passage of the unit's theme: two kept for each. */
const BOOK_CHECKS = [...QUESTIONS_UNITS_A, ...QUESTIONS_UNITS_B].map((s, i) => ({ unit: 13 + Math.floor(i / 2), s }));

/** Questions 1 to 11, in the paper's order. */
export const ENG1_ITEMS: Eng1Item[] = [
  { shape: "read", item: { id: "passage", module: 1, name: "MCQ and short questions", ask: "Read the passage and answer the questions: A. choose the correct answer from the alternatives; B. answer in your own words.", each: 15, minutes: 25, read: true }, sets: [...QUESTIONS_A, ...QUESTIONS_B], models: QUESTIONS_M, units: BOOK_CHECKS },
  { shape: "read", item: { id: "transfer", module: 2, name: "Flow chart and information transfer", each: 10, read: true }, sets: TRANSFER, models: TRANSFER_M },
  { shape: "write", item: { id: "summary", module: 3, name: "Summary", each: 10, write: true }, sets: SUMMARIES, models: SUMMARIES_M },
  { shape: "gaps", item: { id: "clues", module: 4, name: "Cloze test with clues", ask: "Fill in the blanks with suitable words from the box. There are more words than you need. Make grammatical changes if necessary.", each: 0.5, minutes: 8, typed: true }, sets: CLUES, models: CLUES_M },
  { shape: "gaps", item: { id: "cloze", module: 5, name: "Cloze test without clues", ask: "Fill in the blanks with an appropriate word in each gap.", each: 1, minutes: 15 }, sets: CLOZE, models: CLOZE_M },
  { shape: "order", item: { id: "rearrange", module: 6, name: "Rearranging", ask: "Put the sentences in the right order. Write only the letters, not the sentences.", each: 1, minutes: 15, order: true }, sets: [...ORDER_STORIES, ...ORDER_TOPICS], models: ORDER_MODELS },
  { shape: "write", item: { id: "paragraph", module: 7, name: "Paragraph", each: 10, write: true }, sets: PARAGRAPHS, models: PARAGRAPHS_M },
  { shape: "write", item: { id: "story", module: 8, name: "Completing a story", each: 7, write: true }, sets: STORIES, models: STORIES_M },
  { shape: "write", item: { id: "letter", module: 9, name: "Informal letter and e-mail", each: 5, write: true }, sets: LETTERS, models: LETTERS_M },
  { shape: "write", item: { id: "graph", module: 10, name: "Graph and chart", each: 10, write: true }, sets: GRAPHS, models: GRAPHS_M },
  { shape: "write", item: { id: "theme", module: 11, name: "Theme", each: 8, write: true }, sets: THEMES, models: THEMES_M },
];

/** A set as it is printed: no answers. */
function paperOf(x: Eng1Item, s: Eng1Item["sets"][number]): SetPaper {
  const { item } = x;
  if (x.shape === "read") return readPaper(s as ReadSource);
  if (x.shape === "order") return { open: openOrder(s as OrderSource, item.each), box: null };
  if (x.shape === "gaps") return { open: openSet(s as GapSource, item.each), box: (s as GapSource).box?.map((w) => ({ label: w, forms: [] })) ?? null };
  const t = s as WriteTopic;
  return { open: { id: t.id, title: t.title, level: t.level, marks: item.each, pieces: [t.paper.ask], cues: [] }, box: null, write: t.paper };
}
/** Every set of a question with its paper: those of the lists and checks, then the ones of the model tests, then those of other units' checks. */
export const allSets = (x: Eng1Item) => [...[...x.sets, ...x.models].map((s) => ({ s, unit: undefined as number | undefined })), ...(x.units ?? [])].map(({ s, unit }) => ({ s, unit, paper: paperOf(x, s), slug: `${x.item.id}-${s.id}`, key: `set${x.item.module}/${x.item.id}-${s.id}` }));
