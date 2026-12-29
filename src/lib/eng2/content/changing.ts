import type { Chapter } from "@/lib/ict/types";

import { activeToPassive, affirmativeNegative, exclamatoryImperative, passiveSpecial, questionStatement } from "./changing-a";
import { asAndFew, compoundSentences, simpleComplex, threeDegrees } from "./changing-b";

/** Module 6, changing sentences (question 6, 1 × 5). */
export const changingSentences: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["change"],
  lessons: [activeToPassive, passiveSpecial, affirmativeNegative, questionStatement, exclamatoryImperative, threeDegrees, asAndFew, simpleComplex, compoundSentences],
};
