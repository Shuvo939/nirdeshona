import { flat, lessonEntries, matchEntries, type CourseEntry } from "@/lib/course-kit/search";

import { CHALLENGES } from "./challenges";
import { CHAPTERS } from "./content";
import { ICT } from "./kit";
import { LAB_LIST } from "./labs";
import type { LabId } from "./types";

/* Every lesson, lab and challenge of the HSC ICT course as searchable text (lib/course-kit/search.ts). */
export type IctEntry = CourseEntry;

function build(): IctEntry[] {
  const out = lessonEntries(ICT.kit, CHAPTERS);
  for (const x of CHALLENGES) out.push({ id: `ict-ch-${x.key}`, kind: "challenge", chapter: x.chapter, title: x.title, path: `/ict/challenges/${x.key}`, heads: [], text: { title: flat(`${x.title} ${x.lang}`), heads: " ", body: flat(x.md) } });
  return out;
}
let cache: IctEntry[] | null = null;

/** Labs have their names in the dictionary, so the caller passes them. */
export const labEntries = (names: Record<LabId, string>): IctEntry[] =>
  LAB_LIST.map(({ id, chapter }) => ({ id: `ict-lab-${id}`, kind: "lab", chapter, title: names[id], path: `/ict/lab/${id}`, lab: id, heads: [], text: { title: flat(`${names[id]} ${id} lab ল্যাব`), heads: " ", body: " " } }));

// "ict nand gate" looks for the gate.
const COURSE_WORDS = new Set(ICT.words);

/** Entries holding every word of the query, best first: title, then terms and headings, then text. */
export function matchIct(query: string, extra: IctEntry[] = []) {
  cache ??= build();
  return matchEntries(query, [...cache, ...extra], COURSE_WORDS);
}
