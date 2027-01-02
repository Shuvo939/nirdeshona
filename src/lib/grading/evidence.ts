import { normalizeText } from "./normalize";

/*
 * Is a quoted piece really in the student's answer? Compared after normalizeText() (both spellings of
 * ড় ঢ় য়, digits of either script, punctuation and spaces don't matter), with room for a small slip
 * in copying. Pure.
 */

/** Share of letters that may differ. */
const SLIP = 0.1;
/** Shorter quotes must match exactly: one letter is another word there. */
const EXACT_BELOW = 10;
const QUOTE_MAX = 400;

/** Fewest edits that turn `part` into some stretch of `text`; stops caring above `max`. */
function editsWithin(part: string, text: string, max: number): boolean {
  const p = [...part];
  let row = p.map((_, i) => i + 1);
  for (const ch of text) {
    let diagonal = 0; // the match may start anywhere in the text
    let left = 0;
    const next = new Array<number>(p.length);
    for (let i = 0; i < p.length; i++) {
      const v = Math.min(diagonal + (p[i] === ch ? 0 : 1), row[i] + 1, left + 1);
      diagonal = row[i];
      left = v;
      next[i] = v;
    }
    if (next[p.length - 1] <= max) return true;
    row = next;
  }
  return false;
}

const digits = (s: string) => s.match(/\d+/g) ?? [];

export function quoted(evidence: string, answer: string): boolean {
  const text = normalizeText(answer);
  // "first part … second part" quotes two places.
  const parts = evidence.slice(0, QUOTE_MAX).split(/…|\.{3,}/).map((p) => normalizeText(p)).filter(Boolean);
  if (!parts.length) return false;
  const numbers = new Set(digits(text));
  return parts.every((p) => {
    if (text.includes(p)) return true;
    // A changed number is never a slip.
    if (p.length < EXACT_BELOW || digits(p).some((d) => !numbers.has(d))) return false;
    return editsWithin(p, text, Math.floor([...p].length * SLIP));
  });
}

/** Does a comment state a number of marks? It could contradict the mark that code adds up. */
export const saysMarks = (text: string) => /\d+(?:\.\d+)?\s*(?:নম্বর|মার্ক|marks?\b|points?\b|\/\s*\d|out of)/i.test(normalizeText(text, { ignorePunctuation: false }));
