import { authorKey } from "./authors";

/*
 * A search that forgives a small slip: "রবিন্দ্রনাথ", "Rabindranth". Used only when nothing matches the words as
 * they were typed. Letters that sound alike are one letter first (authorKey), then a letter or two may differ.
 */
export const wordKeys = (text: string) => text.split(/[\s,.;:।!?“”"'()—–-]+/u).map(authorKey).filter(Boolean);

/** Letters to change to turn one word into the other, given up beyond `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      low = Math.min(low, row[j]);
    }
    if (low > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

const slack = (w: string) => (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0);

/** How well the words of a query are found: 0 when one of them is not, else higher is closer. */
export function closeness(query: string[], words: string[]): number {
  let score = 0;
  for (const q of query) {
    const max = slack(q);
    let best = max + 1;
    for (const w of words) {
      // The start of a longer word counts too: endings change ("রবীন্দ্রনাথের").
      const d = Math.min(distance(q, w, max), w.length > q.length ? distance(q, w.slice(0, q.length), max) : max + 1);
      if (d < best) best = d;
      if (!best) break;
    }
    if (best > max) return 0;
    score += 1 / (1 + best);
  }
  return query.length ? score / query.length : 0;
}

export type FuzzyRow = { id: string; words: string[] };
export function fuzzyIds(q: string, rows: FuzzyRow[], limit: number): string[] {
  const query = wordKeys(q).slice(0, 6);
  return rows
    .map((r) => ({ id: r.id, s: closeness(query, r.words) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => r.id);
}
