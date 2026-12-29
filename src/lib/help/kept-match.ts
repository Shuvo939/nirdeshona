import { unsigned } from "@/lib/ict/tutor-rules";

import { meaningfulTerms, type Lang } from "./agent-core";
import { followKey, keysOf, normOf, sumKey, withRule } from "./same";
import type { SumRule } from "./same";
import { normalize, search, type HelpDoc } from "./search";

/*
 * Which kept answer fits a question (pure): the same rules on the server, over the rows of sathi_answers
 * (learned.ts), and in the reader's browser, over the files from the CDN (scripts/disha/worker.ts).
 */
export type LearnedHit = { id: string; text: string; question: string; human: boolean; sources: { title: string; path: string }[]; /** Which way of telling it: simple, points:5 … */ form?: string; /** Worked out here from the rule kept with it. */ worked?: boolean };

/** The part of a kept answer that decides. */
export type Kept = { id: string; question: string; norm: string; keys: string[]; answers: string[]; checked: number; first: boolean; human: boolean; uses: number; rule: SumRule | null; sources: { title: string; path: string }[] };
/** What an editor wrote also has words that should find it. */
export type Written = Pick<Kept, "id" | "question" | "answers"> & { aliases: string[]; keywords: string[] };

export const numbersIn = (s: string) => (s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).match(/\d+/g) ?? []).sort().join(",");

/** Every meaningful word of the stored question is in the new one. */
function coversKeyWords(message: string, stored: string): boolean {
  const need = meaningfulTerms(stored);
  if (!need.length) return false;
  const have = new Set(meaningfulTerms(message).map((t) => normalize(t)));
  return need.every((t) => have.has(normalize(t)));
}

/** An editor's answer found by its key words: only when the question itself is covered too. */
export function byKeywords(message: string, all: Written[]): Written | null {
  const digits = numbersIn(message);
  const docs: (HelpDoc & { entry: Written })[] = all.filter((e) => numbersIn(e.question) === digits).map((e) => ({ id: e.id, title: e.question, body: e.answers[0] ?? "", keywords: [...e.keywords, ...e.aliases], entry: e }));
  const top = search(message, docs, 1)[0];
  if (!top || top.score < 5) return null;
  return [top.doc.entry.question, ...top.doc.entry.aliases].some((q) => coversKeyWords(message, q)) ? top.doc.entry : null;
}

/** One version, chosen at random, so the same question doesn't always get the same words. */
export function pickVersion(answers: string[], rand = Math.random()): string | null {
  const ok = answers.map((a) => a.trim()).filter(Boolean);
  return ok.length ? ok[Math.min(ok.length - 1, Math.floor(rand * ok.length))]! : null;
}

/** May this reader have what was written from a paid lesson? */
export type May = (access: string) => Promise<boolean>;
export const NOBODY: May = async () => false;

export type Asked = { message: string; lang: Lang; /** The question before it, for a follow-up. */ before?: string };
export type Found<R extends Kept = Kept> = { row: R; how: "exact" | "close" | "sum" };

/** The keys a question is looked up by. */
export function lookFor(a: Asked) {
  const own = keysOf(a.message, a.lang);
  const follow = a.before ? followKey(a.before, a.message, a.lang) : null;
  const sum = sumKey(a.message, a.lang);
  const exact = new Set([...(a.before ? [] : own.slice(0, 1)), ...(follow ? [follow] : [])]);
  const near = a.before ? [] : own.slice(1);
  return { exact, near, sum, norm: normOf(a.message, a.lang), keys: [...exact, ...near, ...(sum ? [sum.key] : [])] };
}

/** The rows that really fit, the best first. */
export function ranked<R extends Kept>(rows: R[], a: Asked, { exact, near, sum, norm }: ReturnType<typeof lookFor>): Found<R>[] {
  const found = rows.flatMap((row): Found<R>[] => {
    if ((!a.before && row.norm === norm) || row.keys.some((k) => exact.has(k))) return [{ row, how: "exact" }];
    if (row.checked && row.keys.some((k) => near.includes(k))) return [{ row, how: "close" }];
    return row.checked && row.rule && sum && row.keys.includes(sum.key) ? [{ row, how: "sum" }] : [];
  });
  const order = { exact: 0, close: 1, sum: 2 };
  return found.sort((x, y) => Number(y.row.first) - Number(x.row.first) || order[x.how] - order[y.how] || y.row.checked - x.row.checked || y.row.uses - x.row.uses);
}

export function hitOf({ row, how }: Found, a: Asked, numbers?: number[]): LearnedHit | null {
  const text = how === "sum" ? withRule(row.rule!, numbers!, a.lang) : pickVersion(row.answers);
  if (!text && !row.human) return null;
  return { id: row.id, text: tidy(text ?? "", a.message), question: row.question, human: row.human, sources: row.sources, ...(how === "sum" && { worked: true }) };
}
const tidy = (text: string, asked: string) => unsigned(text, asked).replace(/আমি সাথী/g, "আমি দিশা").replace(/\bSathi\b/g, "Disha");
