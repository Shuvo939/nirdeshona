import type { WriteTopic } from "@/lib/course-kit/write";

import type { SetSource } from "../../set-text";
import { MODEL_ARTICLES } from "./articles";
import { MODEL_CHANGE } from "./change";
import { MODEL_COMPLETE } from "./complete";
import { MODEL_COMPOSITIONS } from "./compositions";
import { MODEL_CONNECTORS } from "./connectors";
import { MODEL_LETTERS } from "./letters";
import { MODEL_MARKS } from "./marks";
import { MODEL_MODIFIERS } from "./modifiers";
import { MODEL_NARRATION } from "./narration";
import { MODEL_PARAGRAPHS } from "./paragraphs";
import { MODEL_PHRASES } from "./phrases";
import { MODEL_PREPS } from "./prepositions";
import { MODEL_PRONOUNS } from "./pronouns";
import { MODEL_REPORTS } from "./reports";
import { MODEL_SYNONYMS } from "./synonyms";
import { MODEL_VERBS } from "./verbs";

/** The grammar questions of the model tests, by item: ten each, in no practice list and no check. */
export const MODEL_SETS: Record<string, SetSource[]> = {
  articles: MODEL_ARTICLES,
  prepositions: MODEL_PREPS,
  phrases: MODEL_PHRASES,
  complete: MODEL_COMPLETE,
  verbs: MODEL_VERBS,
  change: MODEL_CHANGE,
  narration: MODEL_NARRATION,
  pronouns: MODEL_PRONOUNS,
  modifiers: MODEL_MODIFIERS,
  connectors: MODEL_CONNECTORS,
  synonyms: MODEL_SYNONYMS,
  punctuation: MODEL_MARKS,
};

/** Their writing questions: ten topics each. */
export const MODEL_TOPICS: Record<string, WriteTopic[]> = { letter: MODEL_LETTERS, report: MODEL_REPORTS, paragraph: MODEL_PARAGRAPHS, composition: MODEL_COMPOSITIONS };
