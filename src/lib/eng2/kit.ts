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

/** HSC English 2nd Paper for the course kit: its settings. The texts are files (./source.ts, lib/course-kit/format.ts). */
export const ENG2: KitDef = {
  kit: KITS.eng2,
  labels: (l) => (labels[l] ??= eng2Labels(getDict(l).ict, l)),
  maker: { path: "studio", icon: "studio" },
  words: ["english", "hsc", "2nd", "second", "paper", "ইংরেজি", "এইচএসসি", "২য়", "দ্বিতীয়", "পত্র"],
  // Every lab made so far: a lab without its name here has no page.
  homeLabs: ["words", "sentence", "tense", "article", "preposition", "verb", "change", "narration", "link", "modifier", "connector", "vocab", "marks"],
  labCount: 13,
  marks: MODULE_MARKS,
  // Strategy has no question of its own: a small mixed paper of three.
  checkItems: { 17: ["verbs", "articles", "connectors"] },
  papers: [
    { id: "grammar", bn: "ব্যাকরণ", en: "Grammar", from: 1, to: 12 },
    { id: "writing", bn: "লেখা", en: "Writing", from: 13, to: 16 },
    { id: "model", bn: "মডেল", en: "Model", soon: { bn: "১০০ নম্বরের পূর্ণ মডেল টেস্ট তৈরি হচ্ছে।", en: "Full model tests of 100 marks are being made." } },
    { id: "board", bn: "বোর্ড", en: "Board", soon: { bn: "আসল প্রশ্নপত্র মিলিয়ে বোর্ড প্রশ্ন যোগ করা হবে।", en: "Board questions will be added once checked against the real papers." } },
  ],
  rules: (id) => RULES[id] ?? Object.fromEntries(Object.entries(WRITE_LESSONS[id] ?? {}).map(([check, lesson]) => [check, { name: "", why: "", lesson }])),
  views: async () => (await import("@/components/eng2/views")).ENG2_VIEWS,
};

/** How its practice sets are marked. */
export const markEng2: Marker = (item, answers, given) => (item.write ? markWriting(answers as WriteTopic, given) : markOf(item, answers as SetSource, given));
