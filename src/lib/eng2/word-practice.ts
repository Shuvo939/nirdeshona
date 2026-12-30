import type { PrepRow, WordRow } from "./board-words";

/* Ten questions from the word lists (components/eng2/words-lab.tsx): the pieces that need no page. */
export type Ask = { key: string; bn: string; right: string[] } & ({ kind: "prep"; text: string } | { kind: "word"; word: string; side: "same" | "opposite"; ask: string });

export const prepKey = (x: { w: string; p: string }) => `p:${x.w}:${x.p}`;
/** The sentence with its preposition left out: the one that follows the word, else the first. */
export function blanked(x: { w: string; p: string; eg: string; k: string }): string {
  const p = x.p.split(" / ")[0];
  const words = x.eg.split(" ");
  const bare = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, "");
  const root = x.w.split(" ")[0].slice(0, 3);
  const start = x.k === "s" ? 0 : Math.max(0, words.findIndex((s) => bare(s).startsWith(root)));
  let at = words.findIndex((s, i) => i >= start && bare(s) === p);
  if (at < 0) at = words.findIndex((s) => bare(s) === p);
  return words.map((s, i) => (i === at ? `____${/[.,?!]$/.exec(s)?.[0] ?? ""}` : s)).join(" ");
}
export const judgePrep = (right: string[], text: string): "ok" | "no" => (right.includes(text.trim().toLowerCase().replace(/\s+/g, " ")) ? "ok" : "no");
/** What the browser kept, whatever it is by now. */
export const hardFrom = (raw: string | null): string[] => {
  try {
    const j: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(j) ? j.filter((x): x is string => typeof x === "string").slice(0, 2000) : [];
  } catch {
    return [];
  }
};
/** Ten of the rows shown, by chance; a word asks for the side the boards asked last, else a side it has. */
export function askWords(list: "prep" | "word", rows: (PrepRow | WordRow)[], chance: () => number, most = 10): Ask[] {
  const bag = [...rows];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(chance() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag.slice(0, most).map((x): Ask => {
    if (list === "prep") {
      const y = x as PrepRow;
      return { kind: "prep", key: prepKey(y), bn: y.bn, right: y.p.split(" / "), text: blanked(y) };
    }
    const y = x as WordRow;
    const side = y.papers[0]?.side ?? (y.opposite.length && chance() < 0.5 ? "opposite" : "same");
    return { kind: "word", key: `w:${y.w}`, bn: y.bn, right: y[side].slice(0, 5), word: y.w, side, ask: `${y.w}:${side}` };
  });
}
