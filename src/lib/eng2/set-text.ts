import { expand, finish, nearest, normSentence } from "@/lib/course-kit/sentence";
import type { OpenSet } from "@/lib/course-kit/sets";
import { normText } from "@/lib/ict/questions";

import { asIn, pieces as wordsOf, unpack } from "./pronouns";

/*
 * Practice sets of the English course as text: a passage with its gaps written in place,
 * {cue|answer|also right#rule@signal} (signal~frame where the answer is the learner's own, ./complete.ts); no cue where the paper gives none ({|the#unique@sun}). The signal is the word in the passage that gives the answer away.
 * Words to find (pronoun reference): {the wrong word|right|also right#rule@signal}; openSet(…, true) sends the passage whole.
 * A sentence to rewrite: {The old sentence. → Passive|New sentence [by him/]|also right#rule@signal}, with [a/b/] for free choices.
 */
export type Gap = { cue: string; answers: string[]; rule: string; signal: string; /** Open answers (completing sentences): the frames that would do, "past,to"; the answers are samples then. */ frame?: string };
export type SetSource = { id: string; title: string; level: 1 | 2 | 3; text: string };
export type { OpenSet };
/** One gap of a marked set. */
export type Marked = { given: string; right: boolean; /** An open answer with a word we cannot judge: not counted, said openly. */ unsure?: boolean; answers: string[]; rule: string; signal: string; /** A whole sentence that is wrong: the right one most like it. */ near?: string; /** A word to be found, and its place among the words of the passage. */ cue?: string; at?: number };

const GAP = /\{([^}]+)\}/g;

export function parseSet(text: string): { pieces: string[]; gaps: Gap[] } {
  const pieces: string[] = [];
  const gaps: Gap[] = [];
  let at = 0;
  for (const m of text.matchAll(GAP)) {
    pieces.push(text.slice(at, m.index));
    at = m.index + m[0].length;
    const [, body, rule, signal] = m[1].match(/^([^#]+)#([a-z]+)@(.+)$/) ?? [];
    if (!body) throw new Error(`bad gap: ${m[0]}`);
    const [cue, ...answers] = body.split("|");
    const [clue, frame] = signal.split("~");
    gaps.push({ cue, answers, rule, signal: clue, ...(frame ? { frame } : {}) });
  }
  pieces.push(text.slice(at));
  return { pieces, gaps };
}

/** `need`: how many of its answers count ("any five"); a set may hold more, as the papers often do. */
export const openSet = (s: SetSource, each: number, hunt = false, need = Infinity): OpenSet => {
  const { pieces, gaps } = parseSet(s.text);
  const marks = Math.min(need, gaps.length) * each;
  if (hunt) return { id: s.id, title: s.title, level: s.level, marks, pieces: [passageOf(s)], cues: Array.from({ length: Math.min(need, gaps.length) }, () => "") };
  return { id: s.id, title: s.title, level: s.level, marks, pieces, cues: gaps.map((g) => g.cue) };
};

/** The passage of a pronoun set as the paper prints it, the wrong words in place. */
export function passageOf(s: SetSource): string {
  const { pieces, gaps } = parseSet(s.text);
  return pieces.map((p, i) => p + (gaps[i]?.cue ?? "")).join("");
}

/** Marks a pronoun set: each wrong word has to be found and put right; right words that were changed are told too. */
export function markHunt(s: SetSource, given: string[]): { gaps: Marked[]; strays: { at: number; word: string; given: string }[] } {
  const { pieces, gaps } = parseSet(s.text);
  const said = unpack(given, passageOf(s));
  let before = "";
  const marked = gaps.map((g, i): Marked => {
    before += pieces[i];
    const at = wordsOf(before).filter((x) => x.n !== undefined).length;
    before += g.cue;
    const a = said.get(at) ?? "";
    return { given: a, right: a.trim() !== "" && g.answers.some((x) => normEnglish(x) === normEnglish(a)), answers: g.answers.map((x) => asIn(g.cue, x)), rule: g.rule, signal: g.signal, cue: g.cue, at };
  });
  const words = wordsOf(passageOf(s)).filter((x) => x.n !== undefined);
  const strays = [...said].filter(([n]) => words[n] && !marked.some((g) => g.at === n)).map(([n, x]) => ({ at: n, word: words[n].text, given: x }));
  return { gaps: marked, strays };
}

const SHORT: [RegExp, string][] = [[/\bcan't\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bshan't\b/g, "shall not"], [/n't\b/g, " not"], [/\bcan not\b/g, "cannot"], [/'ve\b/g, " have"], [/'ll\b/g, " will"], [/'re\b/g, " are"], [/'m\b/g, " am"]];
/** Short and full forms are the same answer: "doesn't go" = "does not go". */
export const normEnglish = (s: string) => SHORT.reduce((t, [a, b]) => t.replace(a, b), normText(s.replace(/[‘’`]/g, "'"))).replace(/\s+/g, " ").trim();

const ARROW = " → ";
export const isRewrite = (g: Gap) => g.cue.includes(ARROW);
export const splitCue = (cue: string) => cue.split(ARROW) as [sentence: string, ask: string];

/** `judge` decides open answers by their frame (./complete.ts); the others must be one of the answers. */
export function markSet(s: SetSource, given: string[], judge?: (frame: string, answer: string) => "ok" | "no" | "unsure"): Marked[] {
  return parseSet(s.text).gaps.map((g, i) => {
    const a = (given[i] ?? "").slice(0, isRewrite(g) ? 240 : 80);
    if (isRewrite(g)) {
      const [old, ask] = splitCue(g.cue);
      const all = g.answers.flatMap(expand);
      const right = all.some((x) => normSentence(x) === normSentence(a));
      return { given: a, right, answers: g.answers.map((x) => finish(expand(x)[0], old, ask)).filter((x, i) => !i || !right || normSentence(x) !== normSentence(a)), rule: g.rule, signal: g.signal, ...(right || !a.trim() ? {} : { near: finish(nearest(a, all), old, ask) }) };
    }
    if (g.frame && judge) {
      const v = g.answers.some((x) => normEnglish(x) === normEnglish(a)) ? "ok" : judge(g.frame, a);
      return { given: a, right: v === "ok", unsure: v === "unsure", answers: g.answers, rule: g.rule, signal: g.signal };
    }
    return { given: a, right: a.trim() !== "" && g.answers.some((x) => normEnglish(x) === normEnglish(a)), answers: g.answers, rule: g.rule, signal: g.signal };
  });
}
