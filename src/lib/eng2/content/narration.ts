import type { Chapter } from "@/lib/ict/types";

import { staysSame, tenseSteps, timeWords, whoSays, whQuestions, yesNoQuestions } from "./narration-a";
import { exclaimWish, indirectToDirect, letUs, ordersRequests, wholeDialogue } from "./narration-b";

/** Module 7, narration (question 7, 5 marks). */
export const narration: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["narration"],
  lessons: [whoSays, tenseSteps, timeWords, staysSame, yesNoQuestions, whQuestions, ordersRequests, letUs, exclaimWish, wholeDialogue, indirectToDirect],
};
