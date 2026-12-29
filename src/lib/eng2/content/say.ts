import type { FillQ } from "@/lib/ict/questions";

/** "does not go" may be written "doesn't go": every accepted answer gets its short form too. */
const shorten = (s: string) =>
  s
    .replace(/\bcannot\b/g, "can't")
    .replace(/\bwill not\b/g, "won't")
    .replace(/\b(do|does|did|is|are|was|were|has|have|had|could|should|would|must) not\b/g, "$1n't");

/** A gap for an article; "×" (nothing) may also be written x, - or 0. */
export function art(q: string, right: "a" | "an" | "the" | "×", why: string, hint?: string): FillQ {
  return { kind: "fill", q, accept: right === "×" ? ["×", "x", "-", "0", "no article", "nothing"] : [right], why, ...(hint ? { hint } : {}) };
}

/** A gap to fill: `q` has ___ for the gap, `right` lists what is right, "a|b". */
export function fill(q: string, right: string, why: string, hint?: string): FillQ {
  const all = right.split("|");
  return { kind: "fill", q, accept: [...new Set([...all, ...all.map(shorten)])], why, ...(hint ? { hint } : {}) };
}
