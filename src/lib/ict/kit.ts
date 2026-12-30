import type { KitDef } from "@/lib/course-kit/content";
import { KITS } from "@/lib/course-kit/kit";
import { getDict } from "@/lib/i18n/dict";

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
  views: async () => (await import("@/components/ict/views")).ICT_VIEWS,
};
