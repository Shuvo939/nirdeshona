import type { Chapter } from "@/lib/ict/types";

import { movementAndMeans, placeWords, timeWords, whereIsTheClue } from "./prepositions-a";
import { adjectivePreps, nounsAndPhrases, oneWordMany, verbPreps } from "./prepositions-b";

/** Module 2, prepositions. */
export const prepositions: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["words", "preposition"],
  lessons: [whereIsTheClue, timeWords, placeWords, movementAndMeans, verbPreps, adjectivePreps, nounsAndPhrases, oneWordMany],
};
