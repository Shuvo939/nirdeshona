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

// Common Bangla endings, longest first: গেটের → গেট, পরীক্ষায় → পরীক্ষা.
const ENDINGS = ["গুলোর", "গুলোতে", "গুলোকে", "গুলো", "গুলি", "দেরকে", "দের", "য়ের", "ের", "এর", "টির", "টার", "টিতে", "টি", "টা", "তে", "কে", "য়", "ে", "র"].map((e) => e.normalize("NFC"));

/** A Bangla word without its ending, when at least three letters stay; other words unchanged. */
export function stemOf(word: string): string {
  const w = word.normalize("NFC");
  if (!/[\u0980-\u09FF]/.test(w)) return w;
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 3) return w.slice(0, -e.length);
  return w;
}

/** Joining words that say nothing about what is looked for. */
const STOP = new Set("ও এবং বা এর কি কী কাকে বলে কেন কীভাবে কিভাবে the a an of in and or to is what how".split(" "));

/** The words of a query (at most 6), without joining words and stray letters; the whole query when nothing else is left. */
export function searchWords(q: string): string[] {
  const base = normalizeQuery(q);
  const words = [...new Set(base.split(" "))].filter((w) => w.length > 1 && !STOP.has(w.toLowerCase()));
  return words.length ? words.slice(0, 6) : base ? [base] : [];
}
