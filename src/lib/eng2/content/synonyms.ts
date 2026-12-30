import type { Chapter } from "@/lib/ict/types";

import { endings, peopleWords, prefixes, sameOpposite, thingWords } from "./synonyms-a";
import { guessPassage, nounPairs, smallWords, verbPairs } from "./synonyms-b";

/** Module 11, synonyms and antonyms (question 11, 5 marks). */
export const synonyms: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["words", "vocab"],
  lessons: [sameOpposite, prefixes, endings, peopleWords, thingWords, verbPairs, nounPairs, smallWords, guessPassage],
};
