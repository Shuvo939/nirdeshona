/*
 * A passage whose wrong words the learner finds: every word of it can be chosen, as on paper, so nothing on the page says which are
 * pronouns, let alone which are wrong. An answer is written "w12=the trees": the thirteenth word, and what should stand there.
 */
const WORD = /[\p{L}\d]+(?:[’'-][\p{L}\d]+)*/gu;

/** A piece of the passage; `n` counts the words from 0, and is missing on the text between them. */
export type Piece = { text: string; n?: number };
export function pieces(passage: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  let n = 0;
  for (const m of passage.matchAll(WORD)) {
    if (m.index > at) out.push({ text: passage.slice(at, m.index) });
    out.push({ text: m[0], n: n++ });
    at = m.index + m[0].length;
  }
  if (at < passage.length) out.push({ text: passage.slice(at) });
  return out;
}

/** How many words may be changed at most: more than the paper has wrong, so the number gives nothing away. */
export const MOST = 12;

// Until January 2027 only pronouns could be touched, and "3=…" meant the fourth of them. Such answers are still kept with old papers.
const PRONOUNS = new Set("one's I me my mine myself we us our ours ourselves you your yours yourself he him his himself she her hers herself it its itself they them their theirs themselves this that these those who whom whose which one".toLowerCase().split(" "));

/** What is written for the words chosen: "w12=the trees". */
export const pack = (picked: Record<number, string>) => Object.entries(picked).map(([n, x]) => `w${n}=${x.trim()}`);
export function unpack(given: string[], passage: string): Map<number, string> {
  const old = given.some((g) => /^\d/.test(g)) ? pieces(passage).flatMap((x) => (x.n !== undefined && PRONOUNS.has(x.text.toLowerCase().replace("’", "'")) ? [x.n] : [])) : [];
  const m = new Map<number, string>();
  for (const g of given) {
    const x = g.match(/^(w?)(\d{1,3})=([^]*)$/);
    const n = x ? (x[1] ? +x[2] : old[+x[2]]) : undefined;
    if (x && n !== undefined && m.size < MOST) m.set(n, x[3].slice(0, 80));
  }
  return m;
}

/** A capital where the word it replaces had one. */
export const asIn = (word: string, x: string) => (/^[A-Z]/.test(word) && word !== "I" ? x[0].toUpperCase() + x.slice(1) : x);
