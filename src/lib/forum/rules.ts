/** Pure helpers for the community (tested). */

export const MAX_TAGS = 5;
export const TITLE_MIN = 10;
export const TITLE_MAX = 160;
export const BODY_MAX = 8000;
export const ANSWER_MIN = 10;

/** "  Physics, #HSC  physics ,  " → ["physics", "hsc"]: lower case, no #, unique, at most 5, 24 chars each. */
export function normalizeTags(input: string | string[]): string[] {
  const parts = Array.isArray(input) ? input : input.split(/[,\n]/);
  const out: string[] = [];
  for (const raw of parts) {
    const t = raw
      .trim()
      .replace(/^#+/, "")
      .replace(/\s+/g, "-")
      .toLowerCase()
      .slice(0, 24)
      .replace(/^-+|-+$/g, "");
    if (t && !out.includes(t)) out.push(t);
    if (out.length === MAX_TAGS) break;
  }
  return out;
}

/** Plain-text preview: markdown marks and links dropped, whitespace folded, cut on a word. */
export function excerpt(body: string, max = 220): string {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).trim()}…`;
}

/** Words worth searching for similar questions (2+ letters, no very common words), at most 8. */
const STOP = new Set(["কি", "কী", "কেন", "কিভাবে", "কীভাবে", "এর", "এবং", "ও", "যে", "এই", "করে", "করা", "হয়", "the", "a", "an", "is", "are", "how", "what", "why", "to", "of", "in", "and", "for", "do", "i"]);
export function searchWords(text: string): string[] {
  const words = text
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w));
  return [...new Set(words)].slice(0, 8);
}

/** Vote value after a click: clicking the same direction again takes the vote back. */
export function nextVote(current: number, clicked: 1 | -1): number {
  return current === clicked ? 0 : clicked;
}
