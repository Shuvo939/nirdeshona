import type { QuestionDisplay } from "@/lib/db/schema";

/*
 * Answer gaps inside a question (pure; used on the server and in the browser).
 *
 * A gap is written `[[1]]`, `[[2]]` … in the stem, in a table cell or in a flow-chart box (QuestionDisplay).
 * - fill_blank with gaps: the answer is `{ blanks: string[] }`, one entry per gap number (gap 1 = blanks[0]);
 *   answer_keys.accepted holds one string per gap, alternatives joined with "||".
 * - short_answer / grammar / written with a single `[[1]]` gap (completing sentences): the answer is `{ text }`,
 *   typed right inside the sentence.
 */

export const GAP_RE = /\[\[(\d{1,2})\]\]/g;
export const MAX_GAPS = 20;

/** The text of every place a gap can be: the stem plus table cells or flow-chart boxes. */
function gapTexts(stem: string, display: QuestionDisplay | null | undefined): string[] {
  const out = [stem];
  if (display?.kind === "table") {
    out.push(...(display.head ?? []));
    for (const r of display.rows) out.push(...r);
  }
  if (display?.kind === "flow") out.push(...display.steps);
  return out;
}

/** Gap numbers in order of first appearance (1-based, as written). */
export function gapNumbers(stem: string, display?: QuestionDisplay | null): number[] {
  const seen: number[] = [];
  for (const t of gapTexts(stem, display)) for (const m of t.matchAll(GAP_RE)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= MAX_GAPS && !seen.includes(n)) seen.push(n);
  }
  return seen;
}

/** How many gaps the answer has (the highest gap number). 0 = no gaps. */
export function gapCount(stem: string, display?: QuestionDisplay | null): number {
  const ns = gapNumbers(stem, display);
  return ns.length ? Math.max(...ns) : 0;
}

/** fill_blank answered gap by gap (`{ blanks }`) rather than as one text. */
export function usesBlanks(q: { type: string; stem: string; display?: QuestionDisplay | null }): boolean {
  return q.type === "fill_blank" && gapCount(q.stem, q.display) > 0;
}

/** A text answer typed inside the sentence (completing sentences). */
export function inlineText(q: { type: string; stem: string; display?: QuestionDisplay | null }): boolean {
  return ["short_answer", "grammar", "written"].includes(q.type) && gapCount(q.stem, q.display) === 1;
}

/** Split one text into plain pieces and gap numbers, for drawing inputs in place. */
export function splitGaps(text: string): (string | number)[] {
  const out: (string | number)[] = [];
  let last = 0;
  for (const m of text.matchAll(GAP_RE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(Number(m[1]));
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Gap label as printed in Bangladeshi papers: (a), (b) … or (ক), (খ) … */
const EN = "abcdefghijklmnopqrst";
const BN = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ", "ট", "ঠ", "ড", "ঢ", "ণ", "ত", "থ", "দ", "ধ", "ন"];
export const gapLabel = (n: number, bn: boolean) => (bn ? BN[n - 1] : EN[n - 1]) ?? String(n);

/** Accepted answers per gap from answer_keys.accepted ("a||b" per gap). */
export const acceptedPerGap = (accepted: string[] | null | undefined): string[][] => (accepted ?? []).map((s) => s.split("||").map((x) => x.trim()).filter(Boolean));

/** Roman numerals for sentences to rearrange, as in the papers: (i), (ii) … */
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
export const roman = (i: number) => ROMAN[i] ?? String(i + 1);
