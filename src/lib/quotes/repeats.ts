import { wordKeys } from "./fuzzy";
import { textKey } from "./text-key";

/*
 * Quotes that are the same one twice: the same letters, or nearly the same words (one word changed, a comma line more).
 * Only quotes that share one of their three longest words are compared, so a few thousand take a moment. Pure.
 */
export type Repeat<T> = { same: boolean; items: T[] };

export function repeats<T extends { id: string; text: string; locale: string }>(list: T[], near = 0.7): Repeat<T>[] {
  const rows = list.map((q) => ({ q, key: textKey(q.text), words: new Set(wordKeys(q.text)) }));
  const parent = rows.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const by = new Map<string, number[]>();
  rows.forEach((r, i) => {
    const long = [...r.words].sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).slice(0, 3);
    for (const k of [`=${r.key}`, ...long]) by.set(k, [...(by.get(k) ?? []), i]);
  });
  for (const at of by.values())
    for (let x = 1; x < at.length; x++)
      for (let y = 0; y < x; y++) {
        const [a, b] = [rows[at[x]], rows[at[y]]];
        if (a.q.locale !== b.q.locale || root(at[x]) === root(at[y])) continue;
        let common = 0;
        for (const w of a.words) if (b.words.has(w)) common++;
        if (a.key === b.key || (common >= 3 && common / (a.words.size + b.words.size - common) >= near)) parent[root(at[x])] = root(at[y]);
      }
  const groups = new Map<number, typeof rows>();
  rows.forEach((r, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), r]));
  return [...groups.values()].filter((g) => g.length > 1).map((g) => ({ same: g.every((r) => r.key === g[0].key), items: g.map((r) => r.q) }));
}
