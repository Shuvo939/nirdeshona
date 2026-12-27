import { list, numbersIn, prose, shape, STRING, textProblems, wordCount, type Contract, type Problem } from "@/lib/ai/contract";
import { banglaShare } from "@/lib/qgen/checks";

import type { Summary, SummaryLang } from "./summary-rules";

export type SummaryCtx = { lang: SummaryLang; course: string; notes: string };

export const WORDS_MAX = 250;
/** A summary longer than this had enough notes to give points and cards. */
const FULL_WORDS = 60;
/** Small counts ("three stages") are the model's own words, not facts from the notes. */
const COUNT_MAX = 12;

/** Numbers (years, amounts) in the summary that the notes don't have. */
export function addedNumbers(text: string, notes: string): string[] {
  const known = numbersIn(notes);
  return [...numbersIn(text.replace(/^\s*[\d০-৯]+[.)।]\s/gm, " "))].filter((n) => !known.has(n) && !(Number.isInteger(Number(n)) && Number(n) <= COUNT_MAX));
}

/**
 * Names the notes don't have. Only for English notes: Bangla has no capital letters, so a name
 * can't be told from another word by rule. Two capitalised words together are surely a name.
 */
export function addedNames(text: string, notes: string): { sure: string[]; maybe: string[] } {
  if ((banglaShare(notes) ?? 1) > 0.2) return { sure: [], maybe: [] };
  const known = notes.toLowerCase();
  const isNew = (w: string) => !known.includes(w.toLowerCase().replace(/(?:es|s)$/, ""));
  const sure: string[] = [];
  const maybe: string[] = [];
  const plain = prose(text).replace(/^\s*#.*$/gm, " ").replace(/\*\*|__/g, "");
  for (const [, run] of plain.matchAll(/(?<=[a-z][,;]? )((?:[A-Z][a-z]{2,})(?: [A-Z][a-z]{2,})*)/g)) {
    const words = run.split(" ");
    if (words.length > 1 && words.every(isNew)) sure.push(run);
    else if (words.some(isNew)) maybe.push(run);
  }
  return { sure, maybe };
}

export const SUMMARY_CONTRACT: Contract<Summary, SummaryCtx> = {
  id: "summary.v1",
  budget: "summary",
  temperature: 0.3,
  maxOutputTokens: () => 1400,
  schema: shape({ summary: STRING, cards: list(shape({ q: STRING, a: STRING })) }),
  check(value, ctx) {
    if (!value) return [];
    const all = [value.summary, ...value.cards.map((c) => `${c.q}\n${c.a}`)].join("\n\n");
    const notes = `${ctx.course}\n${ctx.notes}`;
    const out: Problem[] = textProblems(all, [ctx.lang]);
    const numbers = addedNumbers(all, notes);
    if (numbers.length) out.push({ code: "number", say: `These numbers are not in the notes, remove them: ${numbers.slice(0, 8).join(", ")}.` });
    const names = addedNames(all, notes);
    if (names.sure.length || names.maybe.length) out.push({ code: "name", say: `These names are not in the notes, remove them: ${[...names.sure, ...names.maybe].slice(0, 8).join(", ")}.`, minor: !names.sure.length });
    const words = wordCount(value.summary);
    if (words > WORDS_MAX) out.push({ code: "long", say: `Keep the summary under ${WORDS_MAX} words.`, minor: true });
    if (words > FULL_WORDS && (value.summary.match(/^\s*(?:[-*•]|[\d০-৯]+[.)])\s/gm)?.length ?? 0) < 2) out.push({ code: "points", say: "Give the key ideas as bullet points.", minor: true });
    if (words > FULL_WORDS && !value.cards.length) out.push({ code: "cards", say: "Add the self-check cards.", minor: true });
    return out;
  },
};
