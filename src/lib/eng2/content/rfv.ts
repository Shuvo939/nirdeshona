import type { Chapter } from "@/lib/ict/types";

import { pastAndPastPerfect, perfectSinceFor, presentSignals, readThePassage, subjectVerbAgreement } from "./rfv-a";
import { baseForm, gerundIng, infinitiveParticiple, passiveVerbs, unrealForms } from "./rfv-b";

/** Module 5, right form of verbs. */
export const rightFormOfVerbs: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["verb"],
  lessons: [readThePassage, presentSignals, perfectSinceFor, pastAndPastPerfect, subjectVerbAgreement, passiveVerbs, baseForm, gerundIng, infinitiveParticiple, unrealForms],
};
