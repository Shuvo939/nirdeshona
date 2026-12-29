import { KITS } from "@/lib/course-kit/kit";
import type { KitContent } from "@/lib/course-kit/content";
import { getDict } from "@/lib/i18n/dict";

import { CHALLENGES } from "./challenges";
import { CHAPTERS } from "./content";
import { BOARD_COUNT } from "./content/board";
import { LAB_LIST } from "./labs";

/** HSC ICT for the course kit. */
export const ICT: KitContent = { kit: KITS.ict, units: CHAPTERS, board: BOARD_COUNT, labels: (l) => getDict(l).ict, maker: { path: "code", icon: "code" },
  open: true,
  words: ["ict", "hsc", "আইসিটি", "আইসিটির", "এইচএসসি"],
  homeLabs: ["number", "gates", "circuit", "boolean", "network", "web", "sql", "c", "trace", "flowchart", "python", "subnet"],
  labCount: LAB_LIST.length,
  challenges: CHALLENGES.length,
  views: async () => (await import("@/components/ict/views")).ICT_VIEWS,
};
