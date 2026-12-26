import type { Block } from "../../types";

/** Lesson → block ("2" = 2nd table or cards, "=1" = 1st compare, ">1" = 1st flow) → one explanation per row, side or step (scripts/ict/plain.mjs). */
export type Plain = Record<string, Record<string, string[]>>;

/** Each block's key as the text files name it; blocks that take no explanation have none. */
export function plainKeys(blocks: Block[]): (string | undefined)[] {
  let rows = 0;
  let pairs = 0;
  let flows = 0;
  return blocks.map((b) => (b.t === "table" || b.t === "cards" ? `${++rows}` : b.t === "compare" ? `=${++pairs}` : b.t === "flow" ? `>${++flows}` : undefined));
}

/** How many explanations a block takes. */
export const plainCount = (b: Block) => (b.t === "table" ? b.rows.length - 1 : b.t === "cards" ? b.items.length : b.t === "compare" ? 2 : b.t === "flow" ? b.steps.length : 0);

/** Puts the explanations into the lesson's tables, cards, comparisons and flows. */
export function withPlain(blocks: Block[], p: Record<string, string[]> | undefined): Block[] {
  if (!p) return blocks;
  const keys = plainKeys(blocks);
  return blocks.map((b, i) => {
    const why = keys[i] ? p[keys[i]] : undefined;
    if (!why) return b;
    if (b.t === "table" || b.t === "compare" || b.t === "flow") return { ...b, why };
    if (b.t === "cards") return { ...b, items: b.items.map((x, j) => (why[j] ? { ...x, md: x.md + (x.md.includes("\n") ? "\n\n" : " ") + why[j] } : x)) };
    return b;
  });
}
