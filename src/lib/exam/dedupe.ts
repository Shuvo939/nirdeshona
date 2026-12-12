/*
 * Duplicate detection for the question bank.
 *
 * Exact duplicates: the same normalised stem and the same set of options share a hash (`questions.text_hash`).
 * Options are part of the key on purpose: many MCQs share a stem such as "নিচের কোনটি সঠিক?" but differ in options.
 * Near duplicates are found in Postgres with pg_trgm similarity on the stem (lib/exam/duplicates.ts).
 */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Lower case, no Markdown, punctuation or extra spaces; Bangla digits become ASCII. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFC")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links keep their text
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ") // punctuation, Markdown symbols, ।
    .replace(/\s+/g, " ")
    .trim();
}

/** The text an exact-duplicate hash is built from. */
export function dedupeKey(stem: string, options: string[] = []): string {
  const opts = options.map(normalizeText).filter(Boolean).sort();
  return opts.length ? `${normalizeText(stem)}\u0001${opts.join("\u0002")}` : normalizeText(stem);
}

/** sha-256 (hex) of the dedupe key — Web Crypto, so it runs the same on Workers and in Node. */
export async function questionHash(stem: string, options: string[] = []): Promise<string | null> {
  const key = dedupeKey(stem, options);
  if (!key) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
