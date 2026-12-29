import "server-only";

import type { KitSets } from "@/lib/course-kit/sets";
import { formatNumber } from "@/lib/i18n/config";

import { frame, type Shape } from "./complete";
import { ARTICLE_SETS } from "./content/article-sets";
import { CHANGE_SETS } from "./content/change-sets";
import { COMPLETE_SETS } from "./content/complete-sets";
import { CONNECTOR_SETS } from "./content/connector-sets";
import { MODIFIER_SETS } from "./content/modifier-sets";
import { NARRATION_SETS } from "./content/narration-sets";
import { PHRASE_SETS } from "./content/phrase-sets";
import { PRONOUN_SETS } from "./content/pronoun-sets";
import { PREP_SETS } from "./content/preposition-sets";
import { SYNONYM_SETS } from "./content/synonym-sets";
import { VERB_SETS } from "./content/verb-sets";
import { judgeKind } from "./modify";
import { boxOf } from "./phrases";
import { markHunt, markSet, openSet, parseSet, type SetSource } from "./set-text";
import { formName } from "./verbs";
import { judgeWord } from "./vocab";

/*
 * The practice sets of the grammar questions, by item. A set's page carries openSet() only; the answers
 * stay on the server and come back when the learner hands the set in (/api/course/eng2/sets).
 */
type Item = { id: string; module: number; name: string; each: number; /** Gaps picked from a list (articles), not typed. */ choices?: string[]; /** Each set has its own box of phrases to choose from. */ box?: true; /** The learner writes in their own words; the frame is checked, samples are shown. */ open?: true; /** Whole sentences to rewrite as asked. */ rewrite?: true; /** Wrong pronouns to find in the passage and put right. */ hunt?: true; /** Marked words of the passage: a synonym or antonym for each, written under it. */ words?: true; sets: SetSource[] };
export const SET_ITEMS: Item[] = [
  { id: "articles", module: 1, name: "Articles", each: 0.5, choices: ["a", "an", "the", "×"], sets: ARTICLE_SETS },
  { id: "prepositions", module: 2, name: "Prepositions", each: 0.5, sets: PREP_SETS },
  { id: "phrases", module: 3, name: "Special uses", each: 0.5, box: true, sets: PHRASE_SETS },
  { id: "complete", module: 4, name: "Completing sentences", each: 0.5, open: true, sets: COMPLETE_SETS },
  { id: "verbs", module: 5, name: "Right form of verbs", each: 0.5, sets: VERB_SETS },
  { id: "change", module: 6, name: "Changing sentences", each: 1, rewrite: true, sets: CHANGE_SETS },
  { id: "narration", module: 7, name: "Narration", each: 1, rewrite: true, sets: NARRATION_SETS },
  { id: "pronouns", module: 8, name: "Pronoun reference", each: 1, hunt: true, sets: PRONOUN_SETS },
  { id: "modifiers", module: 9, name: "Modifiers", each: 0.5, open: true, sets: MODIFIER_SETS },
  { id: "connectors", module: 10, name: "Connectors", each: 0.5, sets: CONNECTOR_SETS },
  { id: "synonyms", module: 11, name: "Synonyms and antonyms", each: 0.5, words: true, sets: SYNONYM_SETS },
];

export const setSlug = (item: Item, s: SetSource) => `${item.id}-${s.id}`;
/** Where a learner's result of a set is kept (kit_progress.lesson). */
export const setKey = (item: Item, s: SetSource) => `set${item.module}/${setSlug(item, s)}`;
export const itemOfModule = (n: number) => SET_ITEMS.find((x) => x.module === n) ?? null;
export const setSlugs = () => SET_ITEMS.flatMap((i) => i.sets.map((s) => setSlug(i, s)));

export function findSet(slug: string) {
  for (const item of SET_ITEMS) {
    const at = item.sets.findIndex((s) => setSlug(item, s) === slug);
    if (at < 0) continue;
    const next = item.sets[at + 1];
    return { item, set: item.sets[at], n: at + 1, key: setKey(item, item.sets[at]), open: openSet(item.sets[at], item.each, item.hunt), box: item.box ? boxOf(parseSet(item.sets[at].text).gaps.map((g) => g.answers[0])) : null, next: next ? setSlug(item, next) : null };
  }
  return null;
}

/** The rows of an item's list: slim, no answers. */
export const setRows = (item: Item) => item.sets.map((s, i) => ({ slug: setSlug(item, s), key: setKey(item, s), title: s.title, level: s.level, n: i + 1, no: formatNumber(i + 1, "bn") }));
export type SetRow = ReturnType<typeof setRows>[number];

/** Marks a set, with the name of the form the learner wrote and of the form that was needed. */
export function markOf(slug: string, given: string[]) {
  const f = findSet(slug);
  if (!f) return null;
  const verbs = f.item.id === "verbs";
  const hunt = f.item.hunt ? markHunt(f.set, given) : null;
  const gaps = (hunt?.gaps ?? markSet(f.set, given, f.item.words ? judgeWord : f.item.id === "modifiers" ? judgeKind : (x, a) => frame(x.split(",") as Shape[], a))).map((g, i) => ({ ...g, wrote: !verbs || g.right || !g.given.trim() ? null : formName(g.given, f.open.cues[i]), needed: verbs ? formName(g.answers[0], f.open.cues[i]) : null }));
  const right = gaps.filter((g) => g.right).length;
  return { key: f.key, gaps, right, total: gaps.length, score: right * f.item.each, marks: gaps.length * f.item.each, strays: hunt?.strays ?? [] };
}
export type SetResult = Omit<NonNullable<ReturnType<typeof markOf>>, "key">;

/** For the kit: which sets there are, and how one is marked. */
export const ENG2_SETS: KitSets = { list: SET_ITEMS.flatMap((i) => i.sets.map((s, at) => ({ slug: setSlug(i, s), title: s.title, item: i.id, n: at + 1 }))), mark: markOf };
