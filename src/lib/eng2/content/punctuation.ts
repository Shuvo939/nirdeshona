import type { Chapter } from "@/lib/ict/types";

import { capitalLetters, commasInSentence, commasInTalk, stopQuestionWow, whatMarksDo } from "./punctuation-a";
import { apostrophe, brokenSpeech, speechMarks, wholePassage } from "./punctuation-b";

/** Module 12, punctuation (question 12, 5 marks). */
export const punctuation: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["marks"],
  lessons: [whatMarksDo, capitalLetters, stopQuestionWow, commasInSentence, commasInTalk, apostrophe, speechMarks, brokenSpeech, wholePassage],
};
