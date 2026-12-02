/*
 * Bangla text can store য়/ড়/ঢ় either as one code point (U+09DF/09DC/09DD) or as the
 * base letter + nukta (U+09AF/09A1/09A2 + U+09BC). Articles pasted from different
 * keyboards mix both, so a search must try every spelling.
 */
const PAIRS: [string, string][] = [
  ["য়", "য়"],
  ["ড়", "ড়"],
  ["ঢ়", "ঢ়"],
];

export function normalizeQuery(q: string): string {
  return q.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 80);
}

/** All spellings of the query (at most 2: fully precomposed and fully decomposed). */
export function searchVariants(q: string): string[] {
  const base = normalizeQuery(q);
  let composed = base;
  let decomposed = base;
  for (const [one, two] of PAIRS) {
    composed = composed.split(two).join(one);
    decomposed = decomposed.split(one).join(two);
  }
  return [...new Set([base, composed, decomposed])].filter(Boolean);
}

/** Escape LIKE wildcards so user input is matched literally. */
export function likePattern(s: string): string {
  return `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
