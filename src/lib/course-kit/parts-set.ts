import type { Circuit } from "@/lib/ict/logic";

import type { SetPaper } from "./sets";

/*
 * A question in parts that are written out (ICT's creative questions ক to ঘ, a practical): a stem, each part with its own marks, and the
 * thing it is best answered with (code, a table, a circuit). Nothing here can be marked by a rule, so after handing in the learner gets
 * the model answer of each part and the points its marks are given for, and ticks what they have. Safe for the browser: a paper has no answers.
 */
export type PartTool = "c" | "html" | "sql" | "table" | "circuit";
export type PartTask = { label: string; q: string; marks: number; tools?: PartTool[] };
export type PartPoint = { t: string; m: number };
export type PartsSource = {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  stem: string;
  /** A real board question, worded as in the paper. */
  board?: { name: string; year: number };
  tasks: (PartTask & { model: string; points: PartPoint[] })[];
};
export type PartsPaper = Pick<PartsSource, "stem" | "board"> & { tasks: PartTask[] };

export const partsPaper = (s: PartsSource): SetPaper => {
  const tasks = s.tasks.map(({ label, q, marks, tools }) => ({ label, q, marks, ...(tools?.length ? { tools } : {}) }));
  return { open: { id: s.id, title: s.title, level: s.level, marks: tasks.reduce((n, t) => n + t.marks, 0), pieces: [], cues: [] }, box: null, parts: { stem: s.stem, ...(s.board ? { board: s.board } : {}), tasks } };
};

/** What is written for one part. Pictures of a written page stay on the learner's device; only how many there are is known. */
export type PartAnswer = {
  t?: string;
  /** Code, with its language. */
  c?: string;
  lang?: "c" | "html" | "sql";
  /** A table, row by row, its head first. */
  g?: string[][];
  w?: Circuit;
  /** Pictures. */
  p?: number;
  /** Written on paper. */
  n?: 1;
};
const CHUNK = 560;
/** Twenty pieces is what a question may send (api papers). */
export const ANSWER_ROOM = CHUNK * 20;
const some = (a: PartAnswer | undefined) => !!a && !!(a.t?.trim() || a.c?.trim() || a.g?.some((r, i) => i > 0 && r.some((x) => x.trim())) || a.w?.wires.length || a.p || a.n);

/** The answers of a question as the exam hall keeps them: a list of strings. Null: more than there is room for. */
export function packAnswers(list: PartAnswer[]): string[] | null {
  if (!list.some(some)) return [];
  // Letters outside the common plane (emoji) come in two halves, which a cut could part.
  const text = JSON.stringify(list).replace(/[\u{10000}-\u{10ffff}]/gu, "");
  return text.length > ANSWER_ROOM ? null : (text.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, "g")) ?? []);
}
export function unpackAnswers(given: string[], tasks: number): PartAnswer[] {
  let list: unknown = null;
  try {
    list = JSON.parse(given.join("") || "[]");
  } catch {}
  const had = Array.isArray(list) ? (list as (PartAnswer | null)[]) : [];
  return Array.from({ length: tasks }, (_, i) => {
    const a = had[i];
    if (!a || typeof a !== "object") return {};
    const grid = Array.isArray(a.g) && a.g.every((r) => Array.isArray(r)) ? a.g.slice(0, 40).map((r) => r.slice(0, 12).map(String)) : undefined;
    const wired = a.w && Array.isArray(a.w.nodes) && Array.isArray(a.w.wires) ? a.w : undefined;
    return {
      ...(typeof a.t === "string" ? { t: a.t } : {}),
      ...(typeof a.c === "string" ? { c: a.c, lang: a.lang === "html" || a.lang === "sql" ? a.lang : ("c" as const) } : {}),
      ...(grid ? { g: grid } : {}),
      ...(wired ? { w: wired } : {}),
      ...(Number(a.p) > 0 ? { p: Math.min(6, Number(a.p)) } : {}),
      ...(a.n ? { n: 1 as const } : {}),
    };
  });
}
export const answered = (given: string[], tasks: number) => unpackAnswers(given, tasks).map(some);

/** Which parts an exam asks for: all, or those with these places (from 0). */
export type PartsAsked = "all" | "first" | "last";
export const PARTS_ASKED: readonly PartsAsked[] = ["all", "first", "last"];
/** ক and খ, or গ and ঘ: the halves of a creative question. */
export const askedIn = (asked: PartsAsked | undefined, i: number) => !asked || asked === "all" || (asked === "first" ? i < 2 : i >= 2);
/** Marks of a creative question's halves. */
export const askedWorth = (worth: number, asked: PartsAsked | undefined) => (!asked || asked === "all" ? worth : asked === "first" ? 3 : 7);

export type PartsResult = { parts: { model: string; points: PartPoint[] }[]; right: number; total: number };
/** The model answers and what the marks are for. `right` counts the parts with something in them: no marks are given here. */
export function markParts(s: PartsSource, given: string[]): PartsResult {
  return { parts: s.tasks.map(({ model, points }) => ({ model, points })), right: answered(given, s.tasks.length).filter(Boolean).length, total: s.tasks.length };
}
/** Marks of the ticked points ("1.0": the first point of the second part). */
export const ticked = (parts: PartsResult["parts"], ticks: string[], asked?: PartsAsked) => parts.reduce((sum, p, i) => sum + (askedIn(asked, i) ? p.points.reduce((n, x, k) => n + (ticks.includes(`${i}.${k}`) ? x.m : 0), 0) : 0), 0);
