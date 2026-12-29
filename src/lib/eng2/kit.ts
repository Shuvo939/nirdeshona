import type { KitContent } from "@/lib/course-kit/content";
import { KITS } from "@/lib/course-kit/kit";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { eng2Labels } from "@/lib/i18n/eng2";
import type { IctLabels } from "@/lib/i18n/ict";

import { MODULES } from "./content";

const labels: Partial<Record<Locale, IctLabels>> = {};

/** HSC English 2nd Paper for the course kit. */
export const ENG2: KitContent = {
  kit: KITS.eng2,
  units: MODULES,
  board: {},
  labels: (l) => (labels[l] ??= eng2Labels(getDict(l).ict, l)),
  maker: { path: "studio", icon: "studio" },
  // Not announced yet: no links from the site, no search engines (docs/ENGLISH2.md, phase 8).
  open: false,
  words: ["english", "hsc", "2nd", "second", "paper", "ইংরেজি", "এইচএসসি", "২য়", "দ্বিতীয়", "পত্র"],
  // Every lab made so far: a lab without its name here has no page.
  homeLabs: ["sentence", "tense", "article", "preposition", "verb", "change", "narration", "link", "modifier", "connector", "vocab"],
  labCount: 11,
  challenges: 0,
  sets: async () => (await import("./sets")).ENG2_SETS,
  views: async () => (await import("@/components/eng2/views")).ENG2_VIEWS,
};
