import type { Chapter } from "@/lib/ict/types";

import { clauseOrPhrase, threeIfs, twoActions, unrealPast } from "./completing-a";
import { purposeAndLest, reasonAndContrast, soThat, whoWhatWhere } from "./completing-b";

/** Module 4, completing sentences. */
export const completingSentences: Pick<Chapter, "lessons" | "labs"> = {
  labs: [],
  lessons: [clauseOrPhrase, threeIfs, unrealPast, twoActions, purposeAndLest, soThat, reasonAndContrast, whoWhatWhere],
};
