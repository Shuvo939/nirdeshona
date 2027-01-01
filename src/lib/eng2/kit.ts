import type { KitDef } from "@/lib/course-kit/content";
import type { Marker } from "@/lib/course-kit/file-course";
import { KITS } from "@/lib/course-kit/kit";
import { markWriting, type WriteTopic } from "@/lib/course-kit/write";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { eng2Labels } from "@/lib/i18n/eng2";
import type { IctLabels } from "@/lib/i18n/ict";

import { markOf } from "./marking";
import { MODULE_MARKS } from "./marks";
import { RULES, WRITE_LESSONS } from "./rules";
import type { SetSource } from "./set-text";

const labels: Partial<Record<Locale, IctLabels>> = {};

/** The paper's questions in the board's order: 1 to 12, 13 to 16. */
const GRAMMAR = ["articles", "prepositions", "phrases", "complete", "verbs", "change", "narration", "pronouns", "modifiers", "connectors", "synonyms", "punctuation"];
const WRITING = ["letter", "report", "paragraph", "composition"];

/** HSC English 2nd Paper for the course kit: its settings. The texts are files (./source.ts, lib/course-kit/format.ts). */
export const ENG2: KitDef = {
  kit: KITS.eng2,
  labels: (l) => (labels[l] ??= eng2Labels(getDict(l).ict, l)),
  maker: { path: "studio", icon: "studio" },
  words: ["english", "hsc", "2nd", "second", "paper", "ইংরেজি", "এইচএসসি", "২য়", "দ্বিতীয়", "পত্র"],
  // Every lab made so far: a lab without its name here has no page.
  homeLabs: ["words", "sentence", "tense", "article", "preposition", "verb", "change", "narration", "link", "modifier", "connector", "vocab", "marks"],
  labCount: 13,
  wordLab: "words",
  pair: "eng1",
  marks: MODULE_MARKS,
  // Strategy has no question of its own: a small mixed paper of three.
  checkItems: { 17: ["verbs", "articles", "connectors"] },
  papers: [
    { id: "grammar", bn: "Grammar", en: "Grammar", from: 1, to: 12 },
    { id: "writing", bn: "লেখা", en: "Writing", from: 13, to: 16 },
  ],
  // Ten new sets of every question: eight whole papers in the board's order, then two more of each half.
  models: [
    { id: "whole", bn: "পূর্ণ মডেল", en: "Full model", items: [...GRAMMAR, ...WRITING], from: 0, count: 8, minutes: 180 },
    { id: "grammar", bn: "শুধু grammar", en: "Grammar only", items: GRAMMAR, from: 8, count: 2, minutes: 100 },
    { id: "writing", bn: "শুধু লেখা", en: "Writing only", items: WRITING, from: 8, count: 2, minutes: 80 },
  ],
  rules: (id) => RULES[id] ?? Object.fromEntries(Object.entries(WRITE_LESSONS[id] ?? {}).map(([check, lesson]) => [check, { name: "", why: "", lesson }])),
  views: async () => (await import("@/components/eng2/views")).ENG2_VIEWS,
};

/** How its practice sets are marked. */
export const markEng2: Marker = (item, answers, given) => (item.write ? markWriting(answers as WriteTopic, given) : markOf(item, answers as SetSource, given));
