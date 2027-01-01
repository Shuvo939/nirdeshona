import type { Question } from "@/lib/ict/questions";
import type { Chapter } from "@/lib/ict/types";
import { stripMarks } from "@/lib/course-kit/marks-text";
import type { WriteTopic } from "@/lib/course-kit/write";
import type { SetItem, SetPaper } from "@/lib/course-kit/sets";

import { MODULES } from "./content";
import { MODEL_SETS } from "./content/models";
import { LETTER_TOPICS } from "./content/write-letters";
import { COMPOSITION_TOPICS } from "./content/write-compositions";
import { PARAGRAPH_TOPICS } from "./content/write-paragraphs";
import { REPORT_TOPICS } from "./content/write-reports";
import { FOUNDATION_SETS } from "./content/foundation-sets";
import { ARTICLE_SETS } from "./content/article-sets";
import { CHANGE_SETS } from "./content/change-sets";
import { COMPLETE_SETS } from "./content/complete-sets";
import { CONNECTOR_SETS } from "./content/connector-sets";
import { MARKS_SETS } from "./content/marks-sets";
import { MODIFIER_SETS } from "./content/modifier-sets";
import { NARRATION_SETS } from "./content/narration-sets";
import { PHRASE_SETS } from "./content/phrase-sets";
import { PRONOUN_SETS } from "./content/pronoun-sets";
import { PREP_SETS } from "./content/preposition-sets";
import { SYNONYM_SETS } from "./content/synonym-sets";
import { VERB_SETS } from "./content/verb-sets";
import { boxOf } from "./phrases";
import { openSet, parseSet, type SetSource } from "./set-text";

/*
 * The texts of HSC English 2nd Paper: what its files are made from (scripts/courses/build.ts). Never imported by the site itself:
 * a page or an API reads the files (lib/course-kit/file-course.ts), and lib/course-kit/files.test.ts fails otherwise.
 */
export const ENG2_UNITS: Chapter[] = MODULES.map((u) => ({ ...u, lessons: u.lessons.map((l) => ({ ...l, checks: writtenLast(l.checks) })) }));

/** The board has answers written, so a lesson's last three questions are written ones; the rest keep their order. */
function writtenLast(checks: Question[]): Question[] {
  const written = (q: Question) => ["fill", "number", "order"].includes(q.kind ?? "mcq");
  const last = checks.filter(written).slice(-3);
  return [...checks.filter((q) => !last.includes(q)), ...last];
}

type Item = SetItem & { sets: SetSource[] };
/** The writing studio: questions 13 to 16. Each topic is a set of its question; its model answers come after the learner's own text is handed in. */
export const WRITE_ITEMS: (SetItem & { sets: WriteTopic[] })[] = [
  { id: "letter", module: 13, name: "Formal letter and e-mail", each: 8, write: true, sets: LETTER_TOPICS },
  { id: "report", module: 14, name: "Report", each: 8, write: true, sets: REPORT_TOPICS },
  { id: "paragraph", module: 15, name: "Paragraph", each: 10, write: true, sets: PARAGRAPH_TOPICS },
  { id: "composition", module: 16, name: "Composition", each: 14, write: true, sets: COMPOSITION_TOPICS },
];
export const writePaper = (item: SetItem, t: WriteTopic): SetPaper => ({ open: { id: t.id, title: t.title, level: t.level, marks: item.each, pieces: [t.paper.ask], cues: [] }, box: null, write: t.paper });

export const SET_ITEMS: Item[] = [
  { id: "foundation", module: 0, name: "Foundation", each: 0.5, checkOnly: true, sets: FOUNDATION_SETS },
  { id: "articles", module: 1, name: "Articles", ask: "Fill in the gaps with suitable articles. Put a cross (×) where no article is needed.", each: 0.5, choices: ["a", "an", "the", "×"], sets: ARTICLE_SETS },
  { id: "prepositions", module: 2, name: "Prepositions", ask: "Fill in the gaps with suitable prepositions.", each: 0.5, sets: PREP_SETS },
  { id: "phrases", module: 3, name: "Special uses", ask: "Complete the sentences with suitable words or phrases from the box.", each: 0.5, box: true, sets: PHRASE_SETS },
  { id: "complete", module: 4, name: "Completing sentences", ask: "Complete the sentences with suitable clauses or phrases.", each: 0.5, open: true, sets: COMPLETE_SETS },
  { id: "verbs", module: 5, name: "Right form of verbs", ask: "Complete the passage with the right forms of the verbs in brackets.", each: 0.5, sets: VERB_SETS },
  { id: "change", module: 6, name: "Changing sentences", ask: "Change the underlined sentences as directed in brackets.", each: 1, rewrite: true, sets: CHANGE_SETS },
  { id: "narration", module: 7, name: "Narration", ask: "Change the underlined parts into the narrative style asked for in brackets.", each: 1, rewrite: true, sets: NARRATION_SETS },
  { id: "pronouns", module: 8, name: "Pronoun reference", ask: "Some pronouns in the passage are wrong or unclear. Underline them and write the right words.", each: 1, hunt: true, sets: PRONOUN_SETS },
  { id: "modifiers", module: 9, name: "Modifiers", ask: "Fill in the gaps with modifiers as directed in brackets.", each: 0.5, open: true, sets: MODIFIER_SETS },
  { id: "connectors", module: 10, name: "Connectors", ask: "Complete the passage with suitable sentence connectors.", each: 0.5, sets: CONNECTOR_SETS },
  { id: "synonyms", module: 11, name: "Synonyms and antonyms", ask: "Write a synonym or an antonym of each underlined word, as directed.", each: 0.5, words: true, sets: SYNONYM_SETS },
  { id: "punctuation", module: 12, name: "Punctuation", ask: "Rewrite the passage with capital letters and punctuation marks where necessary.", each: 5, marks: true, sets: MARKS_SETS },
];

/** Every set of an item: those of the lists and checks, then the ones only the model tests use. */
export const allSets = (item: Item): SetSource[] => [...item.sets, ...(MODEL_SETS[item.id] ?? [])];

/** The address of a set, and where a learner's result of it is kept (kit_progress.lesson). */
export const setSlug = (item: SetItem, s: { id: string }) => `${item.id}-${s.id}`;
export const setKey = (item: SetItem, s: { id: string }) => `set${item.module}/${setSlug(item, s)}`;

/** A set as it is printed: its passage without the answers. */
export const paperOf = (item: SetItem, s: SetSource): SetPaper => (item.marks ? { open: { id: s.id, title: s.title, level: s.level, marks: item.each, pieces: [stripMarks(s.text)], cues: [] }, box: null } : { open: openSet(s, item.each, item.hunt), box: item.box ? boxOf(parseSet(s.text).gaps.map((g) => g.answers[0])) : null });
