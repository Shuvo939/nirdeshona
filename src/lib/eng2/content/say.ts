import { expand, finish } from "@/lib/course-kit/sentence";
import { stripMarks } from "@/lib/course-kit/marks-text";
import type { FillQ } from "@/lib/ict/questions";

import { wordOf } from "../vocab";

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

/** A sentence to write anew: `right` lists every right sentence, "He [cannot/can not/] go|…" (course-kit/sentence.ts). */
export function turn(given: string, ask: string, right: string, why: string, hint?: string): FillQ {
  return { kind: "fill", sentence: true, q: `${given} **(${ask})** ___`, accept: right.split("|").flatMap(expand).map((x) => finish(x, given, ask)), why, ...(hint ? { hint } : {}) };
}

/** A sentence to be given its marks: `right` as in the sets, "Don't go,^ Mina."; other right ways after |. The learner starts from the bare words. */
export function marks(right: string, why: string, ask = "চিহ্ন আর বড় হাতের অক্ষর বসাও।", hint?: string): FillQ {
  const all = right.split("|");
  return { kind: "fill", sentence: true, marks: stripMarks(all[0]), q: `${ask} **${stripMarks(all[0])}** ___`, accept: all, why, ...(hint ? { hint } : {}) };
}

/** "Write a synonym (antonym) of this word", marked by the course's store of words (../vocab.ts); the first letter is the hint. */
const askWord = (side: "same" | "opposite") => (w: string, why: string): FillQ => {
  const x = wordOf(w);
  if (!x?.[side].length) throw new Error(`no ${side} for ${w}`);
  return { kind: "fill", q: `**${w}** শব্দের ${side === "same" ? "synonym" : "antonym"}: ___ (${x[side][0][0]}…)`, accept: x[side], why: `${x.bn}। ${why}` };
};
export const same = askWord("same");
export const opposite = askWord("opposite");
