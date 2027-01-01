import type { Block } from "@/lib/ict/types";

/** A lesson's own definitions, formulas, key points, memory aids and tricks, for the revision popup (lib/ict/study-sheet.ts puts them together). */
export type SheetPiece = { terms: { t: string; e: string; d: string; /** An English word of the lesson: how it is said, a sentence, and its relatives. */ w?: { say: string; eg: string; syn?: string; ant?: string } }[]; parts: { kind: "formula" | "keys" | "memory" | "tricks"; title: string; items: string[] }[] };

export function sheetPiece(blocks: Block[]): SheetPiece {
  const out: SheetPiece = { terms: [], parts: [] };
  for (const b of blocks) {
    if (b.t === "def") out.terms.push({ t: b.term, e: b.en ?? "", d: b.md });
    if (b.t === "words") out.terms.push(...b.items.map((w) => ({ t: w.w, e: w.pos, d: w.bn, w: { say: w.say, eg: w.eg, ...(w.syn && { syn: w.syn }), ...(w.ant && { ant: w.ant }) } })));
    if (b.t === "formula") out.parts.push({ kind: "formula", title: b.title, items: [b.expr] });
    if (b.t === "keys") out.parts.push({ kind: "keys", title: b.title ?? "", items: b.items });
    if (b.t === "memory") out.parts.push({ kind: "memory", title: "", items: [b.md] });
    if (b.t === "tricks") out.parts.push({ kind: "tricks", title: "", items: b.items });
  }
  return out;
}
