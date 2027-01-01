import { yearOf, type PrepRow, type WORD_ROWS, type WordRow } from "./board-words";
import { askedInModels } from "./model-words";
import { judgeWord, wordOf, type Card } from "./vocab";

/* Questions from the word lists (components/eng2/words-lab.tsx, vocab-lab.tsx): the pieces that need no page. */
export type Ask = { key: string; bn: string; right: string[]; text: string };
export type Side = "same" | "opposite";
/** One line of question 11: the word and which of the two is wanted. */
export type WordAsk = { w: string; side: Side };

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
/** In a new order, by chance; the list given stays as it is. */
export function mixed<T>(rows: readonly T[], chance: () => number): T[] {
  const bag = [...rows];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(chance() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}
/** Ten of the pairs shown, by chance. */
export const askPreps = (rows: readonly PrepRow[], chance: () => number, most = 10): Ask[] =>
  mixed(rows, chance).slice(0, most).map((x) => ({ key: prepKey(x), bn: x.bn, right: x.p.split(" / "), text: blanked(x) }));

/* ---- Synonyms and antonyms ---- */
export const wordKey = (w: string) => `w:${w}`;
/** How much a word is worth learning first: a board's question counts as two of a model paper's. */
export const weight = (x: WordRow) => {
  const m = askedInModels(x.w);
  return x.papers.length * 2 + m.same + m.opposite;
};
/** Times asked anywhere, and how often each side was wanted. */
export const timesAsked = (x: WordRow) => {
  const m = askedInModels(x.w);
  const same = x.papers.filter((p) => p.side === "same").length + m.same;
  const opposite = x.papers.filter((p) => p.side === "opposite").length + m.opposite;
  return { same, opposite, models: m.same + m.opposite, all: same + opposite };
};
export type Source = "all" | "board" | "model" | "often" | "hard" | "new";
export const SOURCES: readonly Source[] = ["all", "board", "model", "often", "hard", "new"];
export function inSource(x: WordRow, from: Source, hard: ReadonlySet<string>, cards: Record<string, Card>): boolean {
  if (from === "board") return x.papers.length > 0;
  if (from === "model") return timesAsked(x).models > 0;
  if (from === "often") return timesAsked(x).all > 2;
  if (from === "hard") return hard.has(wordKey(x.w));
  return from === "all" || !cards[x.w];
}
/** Words to write, as many as wanted: the side chosen, else the side mostly asked of it; a word without an antonym is never asked for one. */
export function askSheet(rows: readonly WordRow[], side: Side | "both", most: number, chance: () => number): WordAsk[] {
  const able = side === "opposite" ? rows.filter((x) => x.opposite.length) : rows;
  return mixed(able, chance).slice(0, most).map((x) => {
    if (side !== "both") return { w: x.w, side };
    const n = timesAsked(x);
    const other = x.opposite.length > 0 && (n.opposite > n.same || (n.opposite === n.same && chance() < 0.5));
    return { w: x.w, side: other ? "opposite" : "same" };
  });
}
/** A board's own question: its words, in its order, as many as that paper had. */
export const askPaper = (row: (typeof WORD_ROWS)[number]): WordAsk[] => row.words.map(({ w, side }) => ({ w, side }));
/** Half a mark a word, in every paper we read. */
export const WORD_MARK = 0.5;
/** Papers by year, the newest first. */
export const byYear = (rows: typeof WORD_ROWS): [number, typeof WORD_ROWS][] => {
  const m = new Map<number, typeof WORD_ROWS>();
  for (const r of rows) m.set(yearOf(r.ids[0]), [...(m.get(yearOf(r.ids[0])) ?? []), r]);
  return [...m].sort((a, b) => b[0] - a[0]);
};
export type Pair = { w: string; to: string };
/** Words to join with their synonym or antonym: no answer fits two of the words, or a right join would be called wrong. */
export function askPairs(rows: readonly WordRow[], side: Side, chance: () => number, most = 6): Pair[] {
  const out: Pair[] = [];
  for (const x of mixed(rows, chance)) {
    if (out.length === most) break;
    const to = x[side].find((a) => !a.includes(" ") && !out.some((y) => y.to === a || y.w === a || judgeWord(`${y.w}:${side}`, a) === "ok"));
    if (to && !out.some((y) => y.to === x.w || judgeWord(`${x.w}:${side}`, y.to) === "ok" || judgeWord(`${y.w}:${side}`, x.w) === "ok")) out.push({ w: x.w, to });
  }
  return out;
}
export type Level = "new" | "learning" | "known";
/** Known: remembered three times running, each time after a longer gap. */
export const levelOf = (c: Card | undefined): Level => (!c ? "new" : c.box >= 3 ? "known" : "learning");
/** Every card this browser kept: this list's words and those of the books (components/eng1/book-words.tsx), in one store. */
export function allCards(raw: string | null): Record<string, Card> {
  try {
    const j = JSON.parse(raw ?? "{}") as Record<string, Card> | null;
    return Object.fromEntries(Object.entries(j ?? {}).filter(([, c]) => Number.isFinite(c?.box) && Number.isFinite(c?.due)));
  } catch {
    return {};
  }
}
/** The learner's cards of this list, whatever the text is by now. */
export const cardsFrom = (raw: string | null): Record<string, Card> => Object.fromEntries(Object.entries(allCards(raw)).filter(([w]) => wordOf(w)));
export type Run = { at: number; right: number; of: number };
export function runsFrom(raw: string | null): Run[] {
  try {
    const j: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(j) ? j.filter((x): x is Run => Number.isFinite(x?.at) && Number.isFinite(x?.right) && x?.of > 0).slice(-20) : [];
  } catch {
    return [];
  }
}
