/* Text analysis and clean-up for the word counter. Pure functions, Bangla-aware. */

const BN_LETTER = /[ঀ-৿]/u;
const EN_LETTER = /[A-Za-z]/;
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;

/** Common words that say little about a text's topic (Bangla and English). */
const STOP = new Set(
  (
    "a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those i you he she we they me him her us them my your our their not no do does did have has had will would can could should may might so than then there here what which who whom how when where why all any some more most very just also into about over out up " +
    "ও এবং আর বা কিন্তু যে যা যদি তবে তা এই সেই ওই এটা এটি সেটা সেটি এর তার তাদের আমার আমাদের আপনার আপনাদের তোমার আমি আপনি তুমি সে তারা আমরা কি কী না নেই হয় হয়ে হয়েছে হবে ছিল আছে করে করা করেন করতে থেকে জন্য দিয়ে নিয়ে মধ্যে সঙ্গে সাথে একটি একটা এক কোনো সব অনেক খুব শুধু ও"
  ).split(/\s+/),
);

export type TextStats = {
  words: number;
  unique: number;
  avgWord: number;
  longestSentence: number;
  bnLetters: number;
  enLetters: number;
  digits: number;
  lines: number;
  speakingMinutes: number;
};

let seg: Intl.Segmenter | null | undefined;
/** Letters as a reader sees them: a Bangla conjunct with its vowel sign is one. */
export function letters(text: string): number {
  seg ??= typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("bn", { granularity: "grapheme" }) : null;
  if (!seg) return [...text].length;
  let n = 0;
  for (const _ of seg.segment(text)) n++;
  return n;
}

export const wordsOf = (text: string) => text.match(WORD) ?? [];

export function textStats(text: string): TextStats {
  const words = wordsOf(text);
  const lower = words.map((w) => w.toLowerCase());
  const sentences = text.split(/[.!?।॥]+(?:\s|$)/u).filter((s) => s.trim());
  let bn = 0;
  let en = 0;
  let dg = 0;
  for (const ch of text) {
    if (/[0-9০-৯]/.test(ch)) dg++;
    else if (BN_LETTER.test(ch)) bn++;
    else if (EN_LETTER.test(ch)) en++;
  }
  return {
    words: words.length,
    unique: new Set(lower).size,
    avgWord: words.length ? Math.round((words.reduce((s, w) => s + [...w].length, 0) / words.length) * 10) / 10 : 0,
    longestSentence: sentences.reduce((m, s) => Math.max(m, wordsOf(s).length), 0),
    bnLetters: bn,
    enLetters: en,
    digits: dg,
    lines: text ? text.split("\n").length : 0,
    // ~130 words a minute when speaking.
    speakingMinutes: words.length ? Math.max(1, Math.round(words.length / 130)) : 0,
  };
}

/** Most used words without stop words; share is a percentage of all words. */
export function topWords(text: string, n = 8): { word: string; count: number; share: number }[] {
  const words = wordsOf(text).map((w) => w.toLowerCase());
  const counts = new Map<string, number>();
  for (const w of words) if (!STOP.has(w) && !/^[0-9০-৯]+$/.test(w) && [...w].length > 1) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([word, count]) => ({ word, count, share: Math.round((count / words.length) * 1000) / 10 }));
}

/** Shortened words keep their dot: "প্রা. লি.", "ইঞ্জি. রহমান". */
const SHORT = new Set("ইঞ্জি প্রা প্রো অধ্যা অ্যাড এড খ্রি খ্রিষ্ট তাং ইং বাং কোং সম্পা অনু মোসা ব্রি জেনা".split(" "));

export const TRANSFORMS = ["spaces", "lines", "blank", "danda", "quotes", "sentence", "title", "upper", "lower", "bnDigits", "enDigits", "sort", "dedupe", "emoji"] as const;
export type Transform = (typeof TRANSFORMS)[number];

export function transform(text: string, kind: Transform): string {
  switch (kind) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return text.toLowerCase().replace(/(^|[\s(“"'-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
    case "sentence":
      return text.toLowerCase().replace(/(^\s*|[.!?।]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
    case "spaces":
      return text
        .replace(/[ \t ]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .replace(/ ([,.!?;:।])/g, "$1")
        .trim();
    case "lines":
      return text.replace(/\s*\n+\s*/g, " ").trim();
    case "blank":
      return text.replace(/\n[^\S\n]*(?=\n)/g, "").replace(/^\s*\n|\n\s*$/g, "");
    case "danda":
      // A stop, a bar or a colon-like visarga typed for the daari after a Bangla word; "3.5" and "ড. রহমান" stay.
      return text
        .replace(/([ঀ-৿)”’"'])\s*\|+(?=\s|$|[”’"')])/gm, "$1।")
        .replace(/([ঀ-৿]+)[^\S\n]*\.(?=\s|$|[”’"')])/gm, (m, w: string) => (w.length < 3 || SHORT.has(w) ? m : `${w}।`))
        .replace(/[^\S\n]+।/g, "।")
        .replace(/।(?=[ঀ-৿A-Za-z“‘(])/g, "। ");
    case "quotes":
      return text
        .replace(/(^|[\s([{“‘—–-])"(?=\S)/gm, "$1“")
        .replace(/"/g, "”")
        .replace(/(^|[\s([{“—–-])'(?=\S)/gm, "$1‘")
        .replace(/'/g, "’");
    case "sort":
      return text.split("\n").sort((a, b) => a.localeCompare(b, "bn", { numeric: true })).join("\n");
    case "dedupe": {
      const seen = new Set<string>();
      return text
        .split("\n")
        .filter((l) => {
          const k = l.trim();
          if (!k) return true;
          return seen.has(k) ? false : !!seen.add(k);
        })
        .join("\n");
    }
    case "emoji":
      return text.replace(/[^\S\n]?(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu, (m) => (/[©®™]/.test(m) ? m : ""));
    case "bnDigits":
      return text.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
    case "enDigits":
      return text.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  }
}
