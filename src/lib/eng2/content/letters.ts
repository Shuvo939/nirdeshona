import type { Chapter } from "@/lib/ict/types";

import { subjectAndOpening, theFrame, threeParagraphs } from "./letters-a";
import { formalEmail, lastCheck, politeWords } from "./letters-b";

/** Module 13, formal letter and e-mail (question 13, 8 marks). Its practice is the writing studio (write-letters.ts). */
export const letters: Pick<Chapter, "lessons" | "labs"> = {
  labs: [],
  lessons: [theFrame, subjectAndOpening, threeParagraphs, politeWords, formalEmail, lastCheck],
};
