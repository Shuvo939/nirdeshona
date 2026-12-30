import type { Doc, Look } from "./model";
import type { Template } from "./templates";

/* The sheet of paper: its size and the empty room round the words. Everything in millimetres. */

export const PAPERS = { a4: [210, 297], letter: [215.9, 279.4], legal: [215.9, 355.6], a5: [148, 210] } as const;
export const PAPER_IDS = ["a4", "letter", "legal", "a5", "own"] as const;
export type PaperId = (typeof PAPER_IDS)[number];
/** What a sheet of one's own may be. */
export const OWN_W = [100, 420] as const;
export const OWN_H = [120, 594] as const;

export type Margin = { top: number; right: number; bottom: number; left: number };
export const SIDES = ["top", "right", "bottom", "left"] as const;
export const MARGIN = [5, 50] as const;
/** Ready choices; "usual" is the template's own. */
export const MARGIN_SETS = { narrow: 9, normal: 19, wide: 25.4 } as const;

export const sheetOf = (l: Look) => {
  const [w, h] = l.paper === "own" ? l.own : PAPERS[l.paper];
  return { w, h };
};

/** Room at the edges of every page: the person's own, or what suits the template on this size of paper. */
export function marginOf(l: Look, t: Template): Margin {
  if (l.margin) return l.margin;
  const k = Math.min(1, sheetOf(l).w / 210);
  const of = (n: number) => Math.round(n * k * 10) / 10;
  if (t.head === "none") return { top: of(22), right: of(24), bottom: of(20), left: of(24) };
  // Drawings that reach further in from the corners.
  if (t.border && ["flower", "star", "kalka", "wave"].includes(t.border)) return { top: of(19), right: of(20), bottom: of(21), left: of(20) };
  if (t.border) return { top: of(17), right: of(19), bottom: of(17), left: of(19) };
  return { top: of(13), right: of(15), bottom: of(13), left: of(15) };
}

/** Which ready choice the margins are, if any. */
export function marginSet(m: Margin | null): keyof typeof MARGIN_SETS | "usual" | "own" {
  if (!m) return "usual";
  for (const [k, n] of Object.entries(MARGIN_SETS)) if (SIDES.every((s) => m[s] === n)) return k as keyof typeof MARGIN_SETS;
  return "own";
}

/** The printed page is the sheet itself: no margins of the printer's own. */
export const pageCss = (d: Doc) => {
  const { w, h } = sheetOf(d.look);
  return `@media print{@page{size:${w}mm ${h}mm;margin:0}}`;
};
