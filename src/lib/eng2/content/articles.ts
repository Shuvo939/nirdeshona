import type { Chapter } from "@/lib/ict/types";

import { aAnUses, aOrAn, fourQuestions, theKnown } from "./articles-a";
import { names, setPhrases, theSpecial, zeroArticle } from "./articles-b";

/** Module 1, articles. */
export const articles: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["article"],
  lessons: [fourQuestions, aOrAn, aAnUses, theKnown, theSpecial, names, zeroArticle, setPhrases],
};
