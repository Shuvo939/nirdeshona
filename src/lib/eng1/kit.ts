import type { KitDef } from "@/lib/course-kit/content";
import type { Marker } from "@/lib/course-kit/file-course";
import { KITS } from "@/lib/course-kit/kit";
import { markOrder, type OrderSource } from "@/lib/course-kit/order-set";
import { markRead, type ReadSource } from "@/lib/course-kit/read-set";
import { markWriting, type WriteTopic } from "@/lib/course-kit/write";
import { markOf } from "@/lib/eng2/marking";
import type { SetSource } from "@/lib/eng2/set-text";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { eng1Labels } from "@/lib/i18n/eng1";
import type { IctLabels } from "@/lib/i18n/ict";

import { ORDER_RULES } from "./order-rules";
import { CLOZE_RULES, CLUE_RULES, WRITE_LESSONS } from "./rules";

const labels: Partial<Record<Locale, IctLabels>> = {};

/** The paper's marks, unit by unit: foundation, questions 1 to 11 and exam strategy (docs/ENGLISH1.md), then the book, which has none of its own. */
export const MARKS = [0, 15, 10, 10, 5, 10, 10, 10, 7, 5, 10, 8, 0] as const;

const RULES: Record<string, Record<string, { name: string; why: string; lesson: string }>> = { rearrange: ORDER_RULES, clues: CLUE_RULES, cloze: CLOZE_RULES };
const READING = ["passage", "transfer", "summary", "clues", "cloze", "rearrange"];
const WRITING = ["paragraph", "story", "letter", "graph", "theme"];

/** HSC English 1st Paper for the course kit: its settings. The texts are files (./source.ts, lib/course-kit/format.ts). */
export const ENG1: KitDef = {
  kit: KITS.eng1,
  labels: (l) => (labels[l] ??= eng1Labels(getDict(l).ict, l)),
  maker: { path: "studio", icon: "studio" },
  words: ["english", "hsc", "1st", "first", "paper", "ইংরেজি", "এইচএসসি", "১ম", "প্রথম", "পত্র"],
  // Every lab made so far: a lab without its name here has no page.
  homeLabs: ["shorten", "flow", "gap", "order", "graph", "plot", "bookwords"],
  labCount: 7,
  wordLab: "bookwords",
  pair: "eng2",
  marks: MARKS,
  papers: [
    { id: "reading", bn: "Reading", en: "Reading", from: 1, to: 6 },
    { id: "writing", bn: "Writing", en: "Writing", from: 7, to: 11 },
  ],
  // Eight whole papers, every question new in them.
  models: [{ id: "whole", bn: "পূর্ণ মডেল", en: "Full model", items: [...READING, ...WRITING], from: 0, count: 8, minutes: 180 }],
  // Basic English and exam strategy have no question of their own; the units of the book keep theirs (source.ts BOOK_CHECKS).
  checkItems: { 0: ["clues"], 12: ["clues", "rearrange"] },
  rules: (id) => RULES[id] ?? Object.fromEntries(Object.entries(WRITE_LESSONS[id] ?? {}).map(([check, lesson]) => [check, { name: "", why: "", lesson }])),
  views: async () => (await import("@/components/eng1/views")).ENG1_VIEWS,
};

/** How its practice sets are marked. */
export const markEng1: Marker = (item, answers, given) =>
  item.order ? markOrder(answers as OrderSource, item.each, given) : item.read ? markRead(answers as ReadSource, given) : item.write ? markWriting(answers as WriteTopic, given) : markOf(item, answers as SetSource, given);
