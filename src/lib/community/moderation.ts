/*
 * Comment hygiene that needs no AI: a small Bangla/Banglish/English bad-word filter and
 * removal of phone numbers and e-mail addresses before any text goes to a translator.
 * The word list is deliberately short (clear insults only) to avoid blocking ordinary words.
 */

// Matched at the start of a word (so inflections are caught: "হারামজাদাটা").
const STEMS = [
  "চোদ", "চুদ", "খানকি", "খানকী", "মাগি", "মাগী", "হারামজাদ", "হারামি", "হারামী", "শুয়োরের", "শুওরের", "কুত্তার বাচ্চা",
  "বেশ্যা", "বোকাচোদা", "মাদারচোদ", "বানচোদ",
  "chod", "chud", "khanki", "magi", "haramjada", "harami", "bokachoda", "madarchod", "banchod", "behenchod",
  "fuck", "motherfuck", "bitch", "bastard", "asshole", "cunt", "dickhead",
];
// Whole words only (short words that are also parts of innocent ones).
const WORDS = ["বাল", "bal", "shit"];
// Innocent words that begin with a stem.
const ALLOW = ["চোদ্দ", "চোদ্দো", "magic", "magistrate", "magistrates", "chudder"];

/** Lower-case, drop zero-width characters, and squeeze letters repeated 3+ times ("fuuuck"). */
export function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[​-‍﻿]/g, "")
    .replace(/(\p{L})\1{2,}/gu, "$1");
}

const tokenize = (s: string) => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

export function hasBadWords(text: string): boolean {
  const norm = normalize(text);
  const tokens = tokenize(norm);
  for (const t of tokens) {
    if (ALLOW.includes(t)) continue;
    if (WORDS.includes(t)) return true;
    if (STEMS.some((s) => !s.includes(" ") && t.startsWith(s))) return true;
  }
  const spaced = ` ${tokens.join(" ")} `;
  return STEMS.some((s) => s.includes(" ") && spaced.includes(` ${s}`));
}

/** Replace phone numbers and e-mail addresses so personal data never leaves for an AI provider. */
export function redactPersonal(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\+?[0-9০-৯](?:[\s-]?[0-9০-৯]){7,}/g, "[phone]");
}
