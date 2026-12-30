import type { KitDef } from "@/lib/course-kit/content";
import type { Marker } from "@/lib/course-kit/file-course";
import { KITS } from "@/lib/course-kit/kit";
import { markOrder, type OrderSource } from "@/lib/course-kit/order-set";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { eng1Labels } from "@/lib/i18n/eng1";
import type { IctLabels } from "@/lib/i18n/ict";

import { ORDER_RULES } from "./order-rules";

const labels: Partial<Record<Locale, IctLabels>> = {};

/** The paper's marks, unit by unit: foundation, questions 1 to 11 and exam strategy (docs/ENGLISH1.md), then the book, which has none of its own. */
export const MARKS = [0, 15, 10, 10, 5, 10, 10, 10, 7, 5, 10, 8, 0] as const;

/** HSC English 1st Paper for the course kit: its settings. The texts are files (./source.ts, lib/course-kit/format.ts). */
export const ENG1: KitDef = {
  kit: KITS.eng1,
  labels: (l) => (labels[l] ??= eng1Labels(getDict(l).ict, l)),
  maker: { path: "studio", icon: "studio" },
  words: ["english", "hsc", "1st", "first", "paper", "ইংরেজি", "এইচএসসি", "১ম", "প্রথম", "পত্র"],
  // Every lab made so far: a lab without its name here has no page.
  homeLabs: ["order"],
  labCount: 1,
  marks: MARKS,
  papers: [
    { id: "reading", bn: "Reading", en: "Reading", from: 1, to: 6 },
    { id: "writing", bn: "Writing", en: "Writing", from: 7, to: 11 },
    { id: "model", bn: "মডেল", en: "Model", soon: { bn: "১০০ নম্বরের পূর্ণ মডেল টেস্ট তৈরি হচ্ছে।", en: "Full model tests of 100 marks are being made." } },
    { id: "board", bn: "বোর্ড", en: "Board", soon: { bn: "আসল প্রশ্নপত্র মিলিয়ে বোর্ড প্রশ্ন যোগ করা হবে।", en: "Board questions will be added once checked against the real papers." } },
  ],
  rules: (id) => (id === "rearrange" ? ORDER_RULES : undefined),
  views: async () => (await import("@/components/eng1/views")).ENG1_VIEWS,
};

/** How its practice sets are marked. */
export const markEng1: Marker = (item, answers, given) => markOrder(answers as OrderSource, item.each, given);
