import { normalize } from "@/lib/help/search";
import { searchTerms } from "@/lib/tutor/rules";

import { skeleton } from "./rules";

/*
 * Finding things on a PDF page (pure). PDF text comes in pieces placed on the page: pieces on one
 * baseline make a line, and a line is what gets coloured. Bangla is compared by its consonants,
 * which survive the damage of extraction, and a lost conjunct (U+0000 in the text) stands for any.
 */

/** Stands for a glyph the PDF gives no letter for: a letter itself, so normalize() keeps it. */
const LOST = "ʘ";
const key = (s: string) => skeleton(normalize(s.normalize("NFC").replace(/\0/g, LOST))).replace(/\s+/g, " ").trim();
const CLUSTER = /[ক-হড়ঢ়য়ৎ]়?(?:্[ক-হড়ঢ়য়ৎ]়?)*|./gu;

/** The searched words as a pattern over key(): a conjunct may be lost, and a lost mark may stand before any letter. */
function finder(query: string): RegExp | null {
  const parts = normalize(query.normalize("NFC")).trim().match(CLUSTER) ?? [];
  const units = parts.map((p) => ({ k: p === " " ? " " : skeleton(p), joined: p.includes("্") })).filter((u) => u.k);
  if (units.filter((u) => u.k !== " ").length < 2) return null;
  const safe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(units.map((u) => (u.joined ? `(?:${LOST}*${safe(u.k)}|${LOST}+)` : `${LOST}*${safe(u.k)}`)).join(""), "g");
}

/** Pages that have the words, in order, with how often. */
export function searchPages(pages: string[], query: string): { page: number; n: number }[] {
  const re = finder(query);
  if (!re) return [];
  return pages.flatMap((t, i) => {
    const n = key(t).match(re)?.length ?? 0;
    return n ? [{ page: i + 1, n }] : [];
  });
}

/** Which lines hold the searched words (also when they run on to the next line). */
export function linesWith(lines: string[], query: string): number[] {
  const re = finder(query);
  if (!re) return [];
  const has = (k: string) => k.search(re) >= 0;
  const keys = lines.map(key);
  const out = new Set<number>();
  keys.forEach((k, i) => {
    if (has(k)) out.add(i);
    else if (keys[i + 1] && !has(keys[i + 1]) && has(`${k} ${keys[i + 1]}`)) out.add(i).add(i + 1);
  });
  return [...out].sort((a, b) => a - b);
}

/** The lines an answer most likely rests on: those sharing the most words with the question and the answer. */
export function linesBehind(lines: string[], question: string, answer: string, max = 6): number[] {
  const terms = [...new Set([...searchTerms(question, 8), ...searchTerms(answer, 24)])].flatMap((t) => finder(t) ?? []);
  if (!terms.length) return [];
  const scored = lines.map((l, i) => {
    const k = ` ${key(l)}`;
    // From the start of a word: "কোষ" is in "কোষের", not in "আকোষ".
    return { i, s: terms.filter((t) => [...k.matchAll(t)].some((m) => k[m.index - 1] === " ")).length };
  });
  const best = Math.max(0, ...scored.map((x) => x.s));
  if (best < 2 && lines.length > 3) return best ? scored.filter((x) => x.s === best).slice(0, 2).map((x) => x.i) : [];
  return scored
    .filter((x) => x.s >= Math.max(2, Math.ceil(best * 0.6)))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((x) => x.i)
    .sort((a, b) => a - b);
}

/** Can this page's text be used, or must the page be read as a picture? */
export function pageReadable(text: string): boolean {
  return (text.match(/\p{L}/gu)?.length ?? 0) >= 15;
}

/**
 * Many Bangla PDFs lose their conjuncts: "সালোকসংশ্লেষণ" comes out as "সালোকসং ষণ", with a hole or a
 * vowel sign that belongs to nothing. When more than one word in forty is like that, reading the
 * page as a picture gives better text.
 */
export function holed(text: string): boolean {
  const words = text.split(/\s+/).filter((w) => /[\u0980-\u09FF]/.test(w));
  if (words.length < 5) return false;
  const bad = words.filter((w) => /\u0000|\uFFFD|(?:^|[^\u0985-\u09B9\u09BC\u09CE\u09DC-\u09DF\u09F0\u09F1\u09BE-\u09CD])[\u09BE-\u09CD]/.test(w)).length;
  return bad / words.length > 0.025;
}
