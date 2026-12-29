import { normText } from "@/lib/ict/questions";

/*
 * Practice sets of the English course as text: a passage with its gaps written in place,
 * {cue|answer|also right#rule@signal}; no cue where the paper gives none ({|the#unique@sun}). The signal is the word in the passage that gives the answer away.
 */
export type Gap = { cue: string; answers: string[]; rule: string; signal: string };
export type SetSource = { id: string; title: string; level: 1 | 2 | 3; text: string };
/** What the browser gets: the text around the gaps and the cues, never the answers. */
export type OpenSet = { id: string; title: string; level: 1 | 2 | 3; marks: number; pieces: string[]; cues: string[] };
/** One gap of a marked set. */
export type Marked = { given: string; right: boolean; answers: string[]; rule: string; signal: string };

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
    gaps.push({ cue, answers, rule, signal });
  }
  pieces.push(text.slice(at));
  return { pieces, gaps };
}

export const openSet = (s: SetSource, each: number): OpenSet => {
  const { pieces, gaps } = parseSet(s.text);
  return { id: s.id, title: s.title, level: s.level, marks: gaps.length * each, pieces, cues: gaps.map((g) => g.cue) };
};

const SHORT: [RegExp, string][] = [[/\bcan't\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bshan't\b/g, "shall not"], [/n't\b/g, " not"], [/\bcan not\b/g, "cannot"], [/'ve\b/g, " have"], [/'ll\b/g, " will"], [/'re\b/g, " are"], [/'m\b/g, " am"]];
/** Short and full forms are the same answer: "doesn't go" = "does not go". */
export const normEnglish = (s: string) => SHORT.reduce((t, [a, b]) => t.replace(a, b), normText(s.replace(/[‘’`]/g, "'"))).replace(/\s+/g, " ").trim();

export function markSet(s: SetSource, given: string[]): Marked[] {
  return parseSet(s.text).gaps.map((g, i) => {
    const a = (given[i] ?? "").slice(0, 80);
    return { given: a, right: a.trim() !== "" && g.answers.some((x) => normEnglish(x) === normEnglish(a)), answers: g.answers, rule: g.rule, signal: g.signal };
  });
}
