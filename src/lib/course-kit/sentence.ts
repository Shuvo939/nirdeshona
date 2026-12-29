/*
 * Whole English sentences as answers: compared without capitals, commas, end marks and short forms, written with
 * their free choices in one line, and set against the nearest right answer word by word. By rules, no AI.
 */
const SHORT: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bshan't\b/g, "shall not"], [/n't\b/g, " not"], [/\bcan not\b/g, "cannot"],
  [/'ve\b/g, " have"], [/'ll\b/g, " will"], [/'re\b/g, " are"], [/'m\b/g, " am"], [/\b(it|he|she|that|what|there|who|how|here)'s\b/g, "$1 is"], [/\blet's\b/g, "let us"],
];
/** "How nice, isn't it?" and "how nice is not it" read the same. */
export const normSentence = (s: string) =>
  SHORT.reduce((t, [a, b]) => t.replace(a, b), s.normalize("NFC").replace(/[‘’`]/g, "'").toLowerCase())
    .replace(/[.,;:?!"“”।()]+|(^|\s)'|'(?=\s|$)|--|–|—/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** "He [cannot/can not/] go[ now/]": every sentence the brackets allow. An empty choice leaves the words out. */
export function expand(pattern: string): string[] {
  let all = [""];
  for (const part of pattern.split(/(\[[^\]]*\])/)) {
    const choices = part.startsWith("[") ? part.slice(1, -1).split("/") : [part];
    all = all.flatMap((a) => choices.map((c) => a + c));
    if (all.length > 2000) throw new Error(`too many readings: ${pattern}`);
  }
  return all.map((x) => x.replace(/\s+/g, " ").replace(/ ([,.?!])/g, "$1").trim());
}

/** A right sentence with the end mark the task asks for: ? for a question, ! for an exclamation, else a full stop. */
export function finish(sentence: string, given: string, ask: string): string {
  // Direct speech carries its own mark inside the quotes.
  if (/^direct/i.test(ask)) {
    const mark = (q: string) => (/^(how [a-z]+ (the|he|she|it|they)\b|what an? )/i.test(q) ? "!" : /^(am|is|are|was|were|do|does|did|have|has|had|will|can|where|what|why|who|when|how)\b/i.test(q) ? "?" : "");
    const s = sentence.replace(/“([^“”]*?)([,.?!]?)”/, (_, q: string, m: string) => `“${q}${mark(q) || (m && m !== "?" ? m : /”$/.test(sentence) ? "." : ",")}”`);
    return /”$/.test(s) ? s : `${s}.`;
  }
  if (/[.?!”"]$/.test(sentence)) return sentence;
  const asked = /^interrogative/i.test(ask) || (/^(passive|active)/i.test(ask) && /\?["”]?$/.test(given.trim()));
  return sentence + (asked ? "?" : /^exclamatory/i.test(ask) ? "!" : ".");
}

export type DiffWord = { w: string; ok: boolean };
/** The words of both sentences, `ok` where they stand in the other one too, in order. */
export function wordDiff(given: string, right: string): { given: DiffWord[]; right: DiffWord[]; same: number } {
  const split = (s: string) => s.trim().split(/\s+/).filter(Boolean).map((w) => ({ w, k: normSentence(w) }));
  const a = split(given);
  const b = split(right);
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i].k === b[j].k ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const ga = a.map((x) => ({ w: x.w, ok: false }));
  const rb = b.map((x) => ({ w: x.w, ok: false }));
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i].k === b[j].k) {
      ga[i++].ok = true;
      rb[j++].ok = true;
    } else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return { given: ga, right: rb, same: t[0][0] };
}

/** The right answer that is most like what was written. */
export function nearest(given: string, answers: string[]): string {
  let best = answers[0];
  let score = -1;
  for (const a of answers) {
    const d = wordDiff(given, a);
    const s = (2 * d.same) / Math.max(1, d.given.length + d.right.length);
    if (s > score) [best, score] = [a, s];
  }
  return best;
}
