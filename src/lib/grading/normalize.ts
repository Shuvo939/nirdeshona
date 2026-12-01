/*
 * Text normalisation for rule-based grading. Two answers that a teacher would call
 * "the same" should normalise to the same string.
 */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

// Bangla letters that exist both precomposed and as letter + nukta.
const NUKTA_FORMS: [RegExp, string][] = [
  [/ড়/g, "ড়"], // ড়
  [/ঢ়/g, "ঢ়"], // ঢ়
  [/য়/g, "য়"], // য়
];

export type NormalizeOptions = { caseSensitive?: boolean; ignorePunctuation?: boolean };

export function toAsciiDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function normalizeText(input: string, opts: NormalizeOptions = {}): string {
  let s = input.normalize("NFC");
  for (const [re, to] of NUKTA_FORMS) s = s.replace(re, to);
  s = toAsciiDigits(s);
  // Curly quotes and dashes → plain
  s = s.replace(/[‘’‛]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-");
  // Zero-width characters
  s = s.replace(/[​-‍﻿]/g, "");
  if (opts.ignorePunctuation ?? true) {
    s = s.replace(/[.,;:!?'"()[\]{}।॥\-–—/\\]/g, " ");
  }
  if (!opts.caseSensitive) s = s.toLowerCase();
  return s.replace(/\s+/g, " ").trim();
}

/** Parse "3.5", "৩.৫", "1/2", "-2" into a number; null if not a number. */
export function parseNumber(input: string): number | null {
  const s = toAsciiDigits(input.normalize("NFC")).replace(/,/g, "").trim();
  const frac = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}
