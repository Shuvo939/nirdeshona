/*
 * Option letters and numbers follow the question's own language, not the page's: an English
 * question shows A, B, C even on the Bangla site, and a Bangla one ক, খ, গ on the English site.
 * Pure: used on the server, in the runner, the result and the editors.
 */

const BN_LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ", "ট", "ঠ"];
const EN_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

/** "bn" unless the question says "en" (older rows and cached papers may not say). */
export const qLang = (language: string | null | undefined, fallback: string = "bn"): "bn" | "en" => ((language || fallback) === "en" ? "en" : "bn");

export function optionLetter(i: number, language: string | null | undefined, fallback?: string): string {
  const list = qLang(language, fallback) === "en" ? EN_LETTERS : BN_LETTERS;
  return list[i] ?? String(i + 1);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
/** A number in the question's digits (১, ২ … or 1, 2 …). */
export function qNumber(n: number, language: string | null | undefined, fallback?: string): string {
  const s = String(n);
  return qLang(language, fallback) === "en" ? s : s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]!);
}

/** True / false in the question's language ("true" | "false" are stored as is). */
export function tfText(text: string, language: string | null | undefined, fallback?: string): string {
  const en = qLang(language, fallback) === "en";
  if (text === "true") return en ? "True" : "সত্য";
  if (text === "false") return en ? "False" : "মিথ্যা";
  return text;
}
