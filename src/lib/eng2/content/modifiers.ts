import type { Chapter } from "@/lib/ict/types";

import { adjNoun, adverbs, determiners, quantities, whatModifiers } from "./modifiers-a";
import { appositiveClause, misplaced, participles, phrasesAfter } from "./modifiers-b";

/** Module 9, modifiers (question 9, 5 marks). */
export const modifiers: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["modifier"],
  lessons: [whatModifiers, adjNoun, determiners, quantities, adverbs, participles, phrasesAfter, appositiveClause, misplaced],
};
