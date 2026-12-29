import type { KitDef } from "@/lib/course-kit/content";
import type { Marker } from "@/lib/course-kit/file-course";
import { KITS } from "@/lib/course-kit/kit";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { eng2Labels } from "@/lib/i18n/eng2";
import type { IctLabels } from "@/lib/i18n/ict";

import { markOf } from "./marking";
import type { SetSource } from "./set-text";

const labels: Partial<Record<Locale, IctLabels>> = {};

/** HSC English 2nd Paper for the course kit: its settings. The texts are files (./source.ts, lib/course-kit/format.ts). */
export const ENG2: KitDef = {
  kit: KITS.eng2,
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
  views: async () => (await import("@/components/eng2/views")).ENG2_VIEWS,
};

/** How its practice sets are marked. */
export const markEng2: Marker = (item, answers, given) => markOf(item, answers as SetSource, given);
