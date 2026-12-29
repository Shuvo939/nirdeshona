import type { Chapter } from "@/lib/ict/types";

import { beVerbs, doVerbs, nounsPronouns, theSentence, wordJobs } from "./foundation-a";
import { fivePatterns, phraseClause, tenseMap, threeKinds } from "./foundation-b";

/** Module 0, foundation: for those who find grammar hard. No marks of its own, so no sets either. */
export const foundation: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["sentence", "tense"],
  lessons: [theSentence, nounsPronouns, beVerbs, doVerbs, wordJobs, fivePatterns, tenseMap, phraseClause, threeKinds],
};
