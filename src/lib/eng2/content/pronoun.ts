import type { Chapter } from "@/lib/ict/types";

import { noNoun, pointsTo, twoNouns, wholeIdea } from "./pronoun-a";
import { eachNeither, genderCase, numberPerson, wholePassage, whoWhich } from "./pronoun-b";

/** Module 8, pronoun reference (question 8, 5 marks). */
export const pronounReference: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["link"],
  lessons: [pointsTo, twoNouns, noNoun, wholeIdea, numberPerson, eachNeither, whoWhich, genderCase, wholePassage],
};
