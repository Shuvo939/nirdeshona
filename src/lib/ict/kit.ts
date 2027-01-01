import type { KitDef } from "@/lib/course-kit/content";
import { markMcq, type McqSource } from "@/lib/course-kit/mcq-set";
import { markParts, type PartsSource } from "@/lib/course-kit/parts-set";
import type { SetItem } from "@/lib/course-kit/sets";
import { KITS } from "@/lib/course-kit/kit";
import { getDict } from "@/lib/i18n/dict";

import { BOARD_PAPERS } from "./exam-source";
import { LAB_LIST } from "./labs";

/** HSC ICT for the course kit: its settings. The texts are files (./content, lib/course-kit/format.ts); read them with kitContent("ict"). */
export const ICT: KitDef = {
  kit: KITS.ict,
  labels: (l) => getDict(l).ict,
  maker: { path: "code", icon: "code" },
  words: ["ict", "hsc", "আইসিটি", "আইসিটির", "এইচএসসি"],
  homeLabs: ["number", "gates", "circuit", "boolean", "network", "web", "sql", "c", "trace", "flowchart", "python", "subnet"],
  labCount: LAB_LIST.length,
  labs: LAB_LIST,
  papers: [{ id: "cq", bn: "সৃজনশীল", en: "Creative questions", from: 1, to: 6 }],
  // The board asks for any five of eight creative questions, 50 marks, in 2 hours 35 minutes.
  models: [{ id: "board", bn: "বোর্ডের আসল প্রশ্ন", en: "Real board papers", sets: BOARD_PAPERS.map((p) => p.sets), names: BOARD_PAPERS, count: BOARD_PAPERS.length, minutes: 155, choose: 5 }],
  views: async () => (await import("@/components/ict/views")).ICT_VIEWS,
};

/** Creative questions come back with their model answers and points, MCQ papers marked by the key. */
export const markIct = (item: Pick<SetItem, "mcq">, answers: unknown, given: string[]) => (item.mcq ? markMcq(answers as McqSource, given) : markParts(answers as PartsSource, given));
