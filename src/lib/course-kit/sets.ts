import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";

import type { KitContent } from "./content";
import type { McqPaper } from "./mcq-set";
import type { PartsPaper } from "./parts-set";
import type { ReadPaper } from "./read-set";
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
  /** The instruction as a question paper gives it. */
  ask?: string;
  /** Marks for each answer. */
  each: number;
  /** Minutes for one set of it; missing: ten. */
  minutes?: number;
  /** How many answers count where a paper gives more ("any five of seven"). Missing: all of them. */
  need?: number;
  /** Gaps picked from a list (articles), not typed. */
  choices?: string[];
  /** Each set has its own box of phrases to choose from. */
  box?: true;
  /** The words of the box are typed in, in the form the gap asks for, not chosen (English 1st, question 4). */
  typed?: true;
  /** The learner writes in their own words; the frame is checked, samples are shown. */
  open?: true;
  /** Whole sentences to rewrite as asked. */
  rewrite?: true;
  /** Wrong words to find in the passage and put right. */
  hunt?: true;
  /** Marked words of the passage: a synonym or antonym for each, written under it. */
  words?: true;
  /** A text with ten errors in its punctuation marks, to be written out without them (./marks-text.ts). */
  marks?: true;
  /** A piece of writing (./write.ts): its checks are counted, not marks, and model answers come after handing in. */
  write?: true;
  /** Sentences to put in order (./order-set.ts). */
  order?: true;
  /** Questions on a passage (./read-set.ts). */
  read?: true;
  /** A question in written parts, each with its model answer and points (./parts-set.ts). */
  parts?: true;
  /** The MCQ part of a paper (./mcq-set.ts). */
  mcq?: true;
  /** Minutes for a mark, where the board gives this kind of question another time than the paper as a whole. */
  pace?: number;
  /** What a whole question of it is worth, when that is not its unit's marks (KitDef.marks). */
  worth?: number;
  /** Every set of it is for the unit's check. */
  checkOnly?: true;
};
/** What so many right answers are worth. A passage of marks has as many places as it has: its share of the question's marks, in halves. */
export const setScore = (item: Pick<SetItem, "each" | "marks" | "write">, right: number, total: number) =>
  item.write ? { score: right, marks: total } :
  item.marks ? { score: total ? (Math.round((right / total) * item.each * 2) / 2) : 0, marks: item.each } : { score: right * item.each, marks: total * item.each };
/** A set in a list: no passage, no answers. `key` is where the learner's result is kept; `n` its place in its item, from 1 (the first few are free: courses.free_sets). */
export type SetRow = { slug: string; key: string; title: string; level: 1 | 2 | 3; n: number; /** Kept for a unit's check or a model test: never in a list of practice sets, so nobody has seen it before. */ use?: SetUse; /** Kept for the check of this unit, not of its item's own. */ unit?: number };
export type SetUse = "check" | "model";
/** What the browser gets of a set: the text around the gaps and the cues, never the answers. */
export type OpenSet = { id: string; title: string; level: 1 | 2 | 3; marks: number; pieces: string[]; cues: string[] };
/** A word or phrase of the box printed above a passage, with the forms it may take. */
export type BoxPhrase = { label: string; forms: string[] };
export type SetPaper = { open: OpenSet; box: BoxPhrase[] | null; write?: WritePaper; read?: ReadPaper; parts?: PartsPaper; mcq?: McqPaper };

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
    if (at >= 0) return { item, row: item.rows[at], next: item.rows.slice(at + 1).find((r) => !r.use)?.slug ?? null };
  }
  return null;
}
/** The sets for practice. */
export const practiceRows = (item: { rows: SetRow[] }) => item.rows.filter((r) => !r.use);
/** The sets kept for the check of its own unit, or of another (a unit of a book asks a question of the paper on its theme). */
export const checkRows = (item: { rows: SetRow[] }, unit?: number) => item.rows.filter((r) => r.use === "check" && r.unit === unit);
/** The sets of a model test (`n` from 1), in the paper's order; null: there is no such one, or a part of it is still missing. */
export function modelSets(c: Pick<KitContent, "sets" | "models">, group: string, n: number): string[] | null {
  const g = c.models?.find((m) => m.id === group);
  if (!g || !Number.isInteger(n) || n < 1 || n > g.count) return null;
  if (g.sets) return g.sets[n - 1]?.every((s) => !!findSet(c.sets, s)) ? [...g.sets[n - 1]] : null;
  const slugs = (g.items ?? []).map((id) => c.sets?.items.find((i) => i.id === id)?.rows.filter((r) => r.use === "model")[(g.from ?? 0) + n - 1]?.slug);
  return slugs.every((s) => !!s) ? (slugs as string[]) : null;
}
/**
 * Marks got and possible in a paper. What has neither marks nor the learner's own yet doesn't count. `choose`: of the written questions in
 * parts (`parts`: their sets) only so many count, as in "answer any five of eight"; the best ones.
 */
export function paperMarks(result: Record<string, { score: number | null; self?: number; marks: number }> | null | undefined, choose?: number, parts?: readonly string[]) {
  const all = Object.entries(result ?? {}).flatMap(([slug, m]) => ((got) => (got === undefined ? [] : [{ slug, got, marks: m.marks }]))(m.score ?? m.self));
  const some = choose && parts ? all.filter((x) => parts.includes(x.slug)).sort((a, b) => b.got - a.got) : [];
  const out = new Set(some.slice(choose).map((x) => x.slug));
  const kept = all.filter((x) => !out.has(x.slug));
  return { score: kept.reduce((n, x) => n + x.got, 0), marks: kept.reduce((n, x) => n + x.marks, 0) };
}
/** Questions in parts and MCQ papers open in the exam hall only: none of them has an address of its own. */
export const hallOnly = (item: Pick<SetItem, "parts" | "mcq">) => !!(item.parts || item.mcq);
/** A set by its own address. One kept for a check or a model test has none: it opens in the exam hall only (./papers.ts). */
export const practiceSet = (sets: KitSets | undefined, slug: string) => {
  const f = findSet(sets, slug);
  return !f || f.row.use || hallOnly(f.item) ? null : f;
};
export const itemOfUnit = (sets: KitSets | undefined, n: number) => sets?.items.find((i) => i.module === n) ?? null;

/**
 * The questions a unit's check is made of, as many rounds as sets are kept for it: whole questions of the paper, never picked bits. Null for a
 * course or unit whose check is made of its lessons' questions (./unit-check.tsx).
 */
export function checkRounds(c: KitContent, n: number): string[][] | null {
  const lent = c.sets?.items.map((i) => checkRows(i, n)).filter((r) => r.length) ?? [];
  if (lent.length) return Array.from({ length: Math.min(...lent.map((r) => r.length)) }, (_, k) => lent.map((r) => r[k].slug));
  const ids = c.checkItems?.[n];
  const items = ids ? ids.map((id) => c.sets?.items.find((i) => i.id === id)) : [itemOfUnit(c.sets, n)];
  const rows = items.map((i) => (i ? checkRows(i) : []));
  if (rows.some((r) => !r.length)) return null;
  return Array.from({ length: Math.min(...rows.map((r) => r.length)) }, (_, k) => rows.map((r) => r[k].slug));
}

/** The course's own ways of showing a part that can be Pro. */
export type KitViews = {
  set?: (slug: string, locale: Locale) => ReactNode | Promise<ReactNode>;
  challenge?: (key: string, locale: Locale) => ReactNode | Promise<ReactNode>;
};
