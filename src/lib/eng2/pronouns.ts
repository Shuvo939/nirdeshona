/*
 * Pronouns in a passage: every one of them can be touched, so the page itself never says which are wrong.
 * An answer is written "3=the trees": the fourth pronoun of the passage, and what should stand there.
 */
const WORDS = "one's|I|me|my|mine|myself|we|us|our|ours|ourselves|you|your|yours|yourself|he|him|his|himself|she|her|hers|herself|it|its|itself|they|them|their|theirs|themselves|this|that|these|those|who|whom|whose|which|one";
const ONE = new RegExp(`(?<![\\w’'])(?:${WORDS})(?![\\w’'])`, "gi");

/** A piece of the passage; `n` counts the pronouns from 0, and is missing on the text between them. */
export type Piece = { text: string; n?: number };
export function pieces(passage: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  let n = 0;
  for (const m of passage.matchAll(ONE)) {
    if (m.index > at) out.push({ text: passage.slice(at, m.index) });
    out.push({ text: m[0], n: n++ });
    at = m.index + m[0].length;
  }
  if (at < passage.length) out.push({ text: passage.slice(at) });
  return out;
}

/** What is written for the pronouns picked: "3=the trees". */
export const pack = (picked: Record<number, string>) => Object.entries(picked).map(([n, x]) => `${n}=${x.trim()}`);
export function unpack(given: string[], most: number): Map<number, string> {
  const m = new Map<number, string>();
  for (const g of given) {
    const x = g.match(/^(\d{1,3})=([^]*)$/);
    if (x && m.size < most) m.set(+x[1], x[2].slice(0, 80));
  }
  return m;
}

/** A capital where the word it replaces had one. */
export const asIn = (word: string, x: string) => (/^[A-Z]/.test(word) && word !== "I" ? x[0].toUpperCase() + x.slice(1) : x);
