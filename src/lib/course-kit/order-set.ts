import type { OpenSet } from "./sets";

/*
 * Rearranging: sentences printed out of order, to be put back. Written in the right order; each line says which of its words ties it
 * to an earlier line. Pure; the lab in the browser and the marking on the server both use it.
 */
export type OrderLine = {
  t: string;
  /** The word or words in it that show its place, exactly as written. */
  clue: string;
  /** The word they lean on, as written in the nearest earlier line that has it (leansOn); none for the first line. */
  from?: string;
  /** Which rule it is (the course's own list of rules). */
  rule: string;
  why: string;
};
export type OrderSource = { id: string; title: string; level: 1 | 2 | 3; /** A story or a life, or a subject explained. */ kind: "story" | "topic"; lines: OrderLine[] };

/** The printed order: which line stands at a, b, c …; always the same for a set, and no line in its own place. */
export function printed(s: { id: string; title: string; lines: unknown[] }): number[] {
  const n = s.lines.length;
  let h = 2166136261;
  for (const ch of `${s.id}${s.title}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  for (let round = 0; round < 500; round++) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    // Nothing given away: no line in its place, no two that follow each other.
    if (a.every((x, i) => x !== i && a[i + 1] !== x + 1)) return a;
  }
  throw new Error(`${s.id}: no printed order found`);
}

/** The line a line leans on: the nearest earlier one with that word; -1 when there is none. */
export const leansOn = (lines: { t: string; from?: string }[], i: number) => (lines[i].from ? lines.slice(0, i).findLastIndex((l) => l.t.includes(lines[i].from!)) : -1);

export const letterAt = (i: number) => String.fromCharCode(97 + i);

/** The paper: the sentences as printed. */
export const openOrder = (s: OrderSource, each: number): OpenSet => ({ id: s.id, title: s.title, level: s.level, marks: s.lines.length * each, pieces: [""], cues: printed(s).map((i) => s.lines[i].t) });

export type OrderResult = {
  right: number;
  total: number;
  score: number;
  marks: number;
  /** Neighbours that follow each other rightly, wherever they stand. */
  pairs: number;
  places: { given: string; letter: string; right: boolean; line: OrderLine }[];
};

/** `given`: the letter written under 1, 2, 3 …. A mark for each right place. */
export function markOrder(s: OrderSource, each: number, given: string[]): OrderResult {
  const at = printed(s);
  const lineOf = (g: string | undefined) => {
    const i = (g ?? "").trim().toLowerCase().charCodeAt(0) - 97;
    return i >= 0 && i < at.length ? at[i] : -1;
  };
  const places = s.lines.map((line, i) => ({ given: (given[i] ?? "").trim().toLowerCase().slice(0, 1), letter: letterAt(at.indexOf(i)), right: lineOf(given[i]) === i, line }));
  const right = places.filter((p) => p.right).length;
  const pairs = s.lines.slice(1).filter((_, i) => lineOf(given[i]) >= 0 && lineOf(given[i + 1]) === lineOf(given[i]) + 1).length;
  return { right, total: s.lines.length, score: right * each, marks: s.lines.length * each, pairs, places };
}
