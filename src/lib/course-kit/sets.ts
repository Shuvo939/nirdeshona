import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";

import type { WritePaper } from "./write";

/*
 * What a course of the kit can bring besides lessons: practice sets marked on the server, and its own ways of showing things.
 */
/** One question of the paper that has sets: how its sets are shown and marked. */
export type SetItem = {
  id: string;
  /** The unit it belongs to. */
  module: number;
  name: string;
  /** Marks for each answer. */
  each: number;
  /** Gaps picked from a list (articles), not typed. */
  choices?: string[];
  /** Each set has its own box of phrases to choose from. */
  box?: true;
  /** The learner writes in their own words; the frame is checked, samples are shown. */
  open?: true;
  /** Whole sentences to rewrite as asked. */
  rewrite?: true;
  /** Wrong words to find in the passage and put right. */
  hunt?: true;
  /** Marked words of the passage: a synonym or antonym for each, written under it. */
  words?: true;
  /** A passage without marks and capitals, to be written out with them (./marks-text.ts). */
  marks?: true;
  /** A piece of writing (./write.ts): its checks are counted, not marks, and model answers come after handing in. */
  write?: true;
  /** Sentences to put in order (./order-set.ts). */
  order?: true;
};
/** What so many right answers are worth. A passage of marks has as many places as it has: its share of the question's marks, in halves. */
export const setScore = (item: Pick<SetItem, "each" | "marks" | "write">, right: number, total: number) =>
  item.write ? { score: right, marks: total } :
  item.marks ? { score: total ? (Math.round((right / total) * item.each * 2) / 2) : 0, marks: item.each } : { score: right * item.each, marks: total * item.each };
/** A set in a list: no passage, no answers. `key` is where the learner's result is kept; `n` its place in its item, from 1 (the first few are free: courses.free_sets). */
export type SetRow = { slug: string; key: string; title: string; level: 1 | 2 | 3; n: number };
/** What the browser gets of a set: the text around the gaps and the cues, never the answers. */
export type OpenSet = { id: string; title: string; level: 1 | 2 | 3; marks: number; pieces: string[]; cues: string[] };
/** A word or phrase of the box printed above a passage, with the forms it may take. */
export type BoxPhrase = { label: string; forms: string[] };
export type SetPaper = { open: OpenSet; box: BoxPhrase[] | null; write?: WritePaper };

export type KitSets = {
  items: (SetItem & { rows: SetRow[] })[];
  /** The set's paper. */
  paper: (slug: string) => Promise<SetPaper>;
  /** Marks what was handed in; the only thing that reads the answers. Throws when they can't be read. */
  mark: (slug: string, given: string[]) => Promise<{ right: number; total: number }>;
};
export function findSet(sets: KitSets | undefined, slug: string) {
  for (const item of sets?.items ?? []) {
    const at = item.rows.findIndex((r) => r.slug === slug);
    if (at >= 0) return { item, row: item.rows[at], next: item.rows[at + 1]?.slug ?? null };
  }
  return null;
}
export const itemOfUnit = (sets: KitSets | undefined, n: number) => sets?.items.find((i) => i.module === n) ?? null;

/** The course's own ways of showing a part that can be Pro. */
export type KitViews = {
  set?: (slug: string, locale: Locale) => ReactNode | Promise<ReactNode>;
  challenge?: (key: string, locale: Locale) => ReactNode | Promise<ReactNode>;
};
