import type { Chapter } from "@/lib/ict/types";

import { addOrder, causeResult, contrastLesson, timeCondition, whatConnectors } from "./connectors-a";
import { connectorPassage, exampleFactSum, pairsRelatives, purposeAlike } from "./connectors-b";

/** Module 10, connectors (question 10, 5 marks). */
export const connectors: Pick<Chapter, "lessons" | "labs"> = {
  labs: ["connector"],
  lessons: [whatConnectors, addOrder, contrastLesson, causeResult, timeCondition, purposeAlike, pairsRelatives, exampleFactSum, connectorPassage],
};
