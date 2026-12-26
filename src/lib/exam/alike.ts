/*
 * Which questions of a set repeat each other, and which share one passage (no database).
 *
 * Two students' complaints this answers: the same question (or the same one in other words) coming twice in a
 * paper, and the two questions of one stimulus (উদ্দীপক) landing at numbers 13 and 21. Every random paper of
 * the site goes through pickApart() / keepTogether(): the course's tests, "build your own quiz", practice,
 * pattern-made exams and random-mode exams.
 *
 * Works on words, not on AI: cheap enough to run on every draw.
 */
import { normalizeText } from "./dedupe";

const STOP = new Set(
  "কোনটি কোন কোনটিকে কি কী নিচের নিম্নের সঠিক কে এর ও হলো হল হচ্ছে বলে বলা হয় জন্য একটি এবং যে করা করে কত কতটি কয়টি কয়টি থেকে হবে তার থাকে টি নয় উদ্দীপকের উদ্দীপকে আলোকে ব্যবহৃত ব্যবহার i ii iii the a an of is are was what which who in on to for and"
    .split(" ")
    .map(normalizeText),
);
const ending = /(?:গুলোর|গুলো|টির|টিকে|টি|ের|কে|তে|র|ে)$/u;

/** The meaning-carrying words of a text, endings trimmed (কম্পিউটারের = কম্পিউটার). */
function words(s: string): Set<string> {
  const out = new Set<string>();
  for (const w of normalizeText(s.replace(/!\[[^\]]*\]\(([^)]*)\)/g, " $1 ")).split(" ")) {
    if (!w || STOP.has(w)) continue;
    const t = w.length > 3 ? w.replace(ending, "") : w;
    if (t) out.add(t);
  }
  return out;
}

/** Splits a stem into its stimulus (story, table, picture or code) and what is asked about it. */
export function splitStimulus(stem: string): { stimulus: string | null; ask: string } {
  const s = stem.trim();
  let cut = -1;
  const fence = /^```[\s\S]*?\n```[ \t]*(?:\n|$)/.exec(s);
  if (fence) cut = fence[0].length;
  else {
    const m = /\n[ \t]*\n/.exec(s);
    if (m) cut = m.index;
  }
  if (cut <= 0) return { stimulus: null, ask: s };
  let head = s.slice(0, cut).trim();
  let ask = s.slice(cut).trim();
  // A bold title over a table: the table belongs to the stimulus.
  if (/^\*\*[^\n]*\*\*$/.test(head) && ask.startsWith("|")) {
    const m = /\n[ \t]*\n/.exec(ask);
    if (m) {
      head += ask.slice(0, m.index);
      ask = ask.slice(m.index).trim();
    }
  }
  // "… হলো—" followed by i, ii, iii is the question itself, not a passage.
  if (!ask || /^(?:i|১|1)[.)]\s/.test(ask) || /[—–:?-]$/.test(head)) return { stimulus: null, ask: s };
  return { stimulus: head, ask };
}

export type Sketch = { group: string | null; words: Set<string>; ask: Set<string>; numbers: string; /** Single letters (vitamin A / vitamin C). */ letters: string; answer: string | null; statements: boolean };

/** What the comparison needs of one question. `answers` = the right options' texts, when known. */
export function sketch(q: { stem: string; answers?: string[] | null; parentId?: string | null }): Sketch {
  // NFKC: (377)₈ and $(377)_8$ are the same number.
  const flat = q.stem.normalize("NFKC");
  const { stimulus, ask } = splitStimulus(flat);
  const key = stimulus ? stimulus.replace(/\s+/g, "").toLowerCase() : null;
  const all = normalizeText(flat);
  return {
    group: key && key.length >= 12 ? key : null,
    words: words(flat),
    ask: words(ask),
    numbers: (all.match(/\d+/g) ?? []).sort().join(","),
    letters: (all.match(/(?<![\p{L}\p{M}])[a-z](?![\p{L}\p{M}])/gu) ?? []).sort().join(","),
    answer: q.answers?.length ? q.answers.map((a) => normalizeText(a) || a.trim()).sort().join("|") : null,
    statements: /(^|\n)\s*iii[.)]\s/.test(q.stem),
  };
}

function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n);
}

/**
 * 2 = the same question, perhaps in other words: never both in one paper.
 * 1 = very close (same answer, much the same words): both only when the pool has nothing else.
 */
export function alike(a: Sketch, b: Sketch): 0 | 1 | 2 {
  const sameAnswer = a.answer !== null && a.answer === b.answer;
  // Two questions on one passage differ in what they ask.
  if (a.group && a.group === b.group) {
    const o = overlap(a.ask, b.ask);
    return o >= 0.99 || (sameAnswer && o >= 0.6) ? 2 : 0;
  }
  const o = overlap(a.words, b.words);
  if (a.statements || b.statements) return o >= 0.85 && a.numbers === b.numbers ? 2 : 0;
  if (sameAnswer) {
    if (o >= 0.6) return a.numbers === b.numbers || !a.numbers || !b.numbers ? 2 : 1;
    const wordy = /\p{L}{3}/u.test(a.answer!);
    if (o >= 0.4 && wordy) return 2;
    if (o >= (wordy ? 0.25 : 0.4)) return 1;
    return 0;
  }
  // The same thing asked with another right option ("… কোনটি ব্যবহৃত হয়?").
  return o >= 0.75 && a.numbers === b.numbers && a.letters === b.letters ? (o >= 0.99 ? 2 : 1) : 0;
}

/**
 * Takes `count` questions from `pool` (already in the order they should be tried) so that none repeats another.
 * Very close ones only fill the paper up when the pool is too small; repeats never do.
 */
export function pickApart<T>(pool: readonly T[], count: number, of: (q: T) => Sketch | undefined, taken: readonly Sketch[] = []): T[] {
  const out: T[] = [];
  const seen: Sketch[] = [...taken];
  const close: { q: T; s: Sketch }[] = [];
  for (const q of pool) {
    if (out.length >= count) return out;
    const s = of(q);
    if (!s) {
      out.push(q);
      continue;
    }
    let worst = 0;
    for (const x of seen) {
      worst = Math.max(worst, alike(s, x));
      if (worst === 2) break;
    }
    if (worst === 0) {
      out.push(q);
      seen.push(s);
    } else if (worst === 1) close.push({ q, s });
  }
  for (const { q, s } of close) {
    if (out.length >= count) break;
    if (seen.some((x) => alike(s, x) === 2)) continue;
    out.push(q);
    seen.push(s);
  }
  return out;
}

/** Moves every question of a passage right after the first one of that passage; the rest keep their order. */
export function keepTogether<T>(list: readonly T[], groupOf: (q: T) => string | null | undefined): T[] {
  const groups = new Map<string, T[]>();
  for (const q of list) {
    const g = groupOf(q);
    if (g) groups.set(g, [...(groups.get(g) ?? []), q]);
  }
  const done = new Set<string>();
  return list.flatMap((q) => {
    const g = groupOf(q);
    if (!g) return [q];
    if (done.has(g)) return [];
    done.add(g);
    return groups.get(g)!;
  });
}

/** Numbers the questions of a list that repeat each other, and those on one passage (for quizzes drawn in the browser). */
export function marksOf(list: readonly (Sketch | undefined)[]): { same?: number; group?: number }[] {
  const same: (number | undefined)[] = list.map(() => undefined);
  const groups = new Map<string, number>();
  const count = new Map<string, number>();
  for (const s of list) if (s?.group) count.set(s.group, (count.get(s.group) ?? 0) + 1);
  list.forEach((s, i) => {
    if (!s) return;
    if (s.group && count.get(s.group)! > 1 && !groups.has(s.group)) groups.set(s.group, groups.size);
    for (let j = 0; j < i; j++) {
      const o = list[j];
      if (o && alike(s, o) === 2) {
        same[j] ??= j;
        same[i] = same[j];
        return;
      }
    }
  });
  return list.map((s, i) => ({ ...(same[i] !== undefined && { same: same[i] }), ...(s?.group && groups.has(s.group) && { group: groups.get(s.group) }) }));
}
