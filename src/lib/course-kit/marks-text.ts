/*
 * Punctuation as an answer: a text without marks and capitals, written out again with them. Compared mark by mark, by rules, no AI.
 *
 * The right text is written as it should stand, with two small signs for the marking:
 *   a comma says why it is there: ,^ calling somebody  ,+ a list  ,- a part before or beside the sentence  ,* after yes, no, well
 *     (a comma that touches a speech mark needs none: it is the comma of "he said");
 *   !/. or ./! or !/, : any of these marks is right;   ~ after a comma: it may be there or not (never counted).
 */
export type MarkKind = "start" | "name" | "end" | "ask" | "wow" | "call" | "list" | "part" | "yes" | "tag" | "open" | "close" | "apos";
export type Word = { pre: boolean; core: string; post: string[]; closed: boolean; /** The mark was written after the closing speech mark. */ late: boolean };
type RightWord = Word & { why: string; free: boolean; /** Who speaks ("Mina:"), at the start of a line: nothing is asked of it. */ label?: boolean };
/** A place where a mark or a capital has to stand: at word `at` (what stands before it, the word itself, or what follows it). */
export type Point = { at: number; kind: MarkKind; /** The place as it should stand. */ right: string };

const straight = (s: string) => s.normalize("NFC").replace(/[“”„]|''|‘‘|’’/g, '"').replace(/[‘’`´]/g, "'");
/** A mark written apart ("going ?") belongs to the word before it; an opening speech mark to the word after it. */
const tidy = (s: string) => straight(s).replace(/([.,?!;:])(["'])?(?=[A-Za-z]{2})/g, "$1$2 ").replace(/\s+/g, " ").replace(/ ([.,?!;:]+)/g, "$1").trim();

function readWord(w: string, right: boolean): RightWord | null {
  const m = w.match(/^(["'(]*)([A-Za-z0-9][A-Za-z0-9'-]*?)?((?:'(?=[^A-Za-z0-9]*$))?[^A-Za-z0-9]*)$/);
  if (!m?.[2]) return null;
  let core = m[2];
  let tail = m[3];
  // An apostrophe at the end (boys') is part of the word; after another mark, or in an answer where the word was opened, it closes speech.
  if (tail.startsWith("'") && /s$/i.test(core) && !m[1].includes("'")) {
    core += "'";
    tail = tail.slice(1);
  }
  const why = right ? (tail.match(/,([-^+*])/)?.[1] ?? "") : "";
  const free = right && tail.includes("~");
  const q = tail.search(/["']/);
  const marks = [...tail.replace(/,[-^+*]/, ",")].filter((c) => ".,?!;:".includes(c));
  return { pre: /["']/.test(m[1]), core, post: marks, closed: q >= 0, late: q >= 0 && /[.,?!]/.test(tail.slice(q)), why, free };
}
const words = (s: string, right: boolean) => tidy(s).split(" ").flatMap((w) => readWord(w, right) ?? []).map((w): RightWord => (w.post[0] === ":" && !w.pre && upper(w.core) ? { ...w, label: true } : w));
const bare = (core: string) => core.replace(/'/g, "").toLowerCase();
const upper = (core: string) => /^[A-Z]/.test(core);

const show = (w: Word, next?: Word) => `${w.pre ? "“" : ""}${w.core.replace(/'/g, "’")}${w.late ? "”" : ""}${w.post.slice(0, 1).join("")}${w.closed && !w.late ? "”" : ""}${next ? ` ${next.pre ? "“" : ""}${next.core.replace(/'/g, "’")}` : ""}`;

/** The text as it should be read: the signs for the marking taken out, speech marks curled. */
export const cleanMarks = (text: string) => text.replace(/,[-^+*]/g, ",").replace(/,~/g, ",").replace(/([.,?!])\/[.,?!]/g, "$1").replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”").replace(/'/g, "’");
/** The text as the paper prints it: small letters, no marks. */
export const stripMarks = (text: string) => words(text, true).map((w) => bare(w.core)).join(" ");

/** Every place of a text that wants a mark or a capital, in order. */
export function pointsOf(text: string): Point[] {
  const all = words(text, true);
  const out: Point[] = [];
  all.forEach((w, i) => {
    const prev = all[i - 1];
    const next = all[i + 1];
    const add = (kind: MarkKind, right: string) => out.push({ at: i, kind, right });
    if (w.label) return;
    const newSentence = !!prev && prev.post.some((m) => m !== ",") && !prev.closed && !prev.label;
    if (w.pre) add("open", show({ ...w, post: [], closed: false }));
    else if (upper(w.core) && !newSentence) add(i === 0 || prev.label || (prev.closed && prev.post[0] !== ",") ? "start" : "name", show({ ...w, post: [], closed: false }));
    if (w.core.includes("'")) add("apos", show({ ...w, pre: false, post: [], closed: false }));
    const m = w.post[0];
    if (m && !w.free) {
      const kind: MarkKind = m === "?" ? "ask" : m === "!" ? "wow" : m === "." ? "end" : w.closed || next?.pre ? "tag" : ({ "^": "call", "+": "list", "-": "part", "*": "yes" } as Record<string, MarkKind>)[w.why];
      if (!kind) throw new Error(`a comma without its reason after "${w.core}": ${text.slice(0, 40)}`);
      add(kind, show({ ...w, pre: false, closed: false, late: false }, m !== "," && !w.closed && next && !next.pre && !next.label ? next : undefined));
    }
    if (w.closed) add("close", show({ ...w, pre: false }));
  });
  return out;
}

/** For each word of the right text, the learner's word that answers to it (words may have been lost or changed on the way). */
function align(right: Word[], given: Word[]): (number | null)[] {
  const a = right.map((w) => bare(w.core));
  const b = given.map((w) => bare(w.core));
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: (number | null)[] = a.map(() => null);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) out[i++] = j++;
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/** Words for people that are written both ways when somebody is called: sir, Sir. */
const EITHER = /^(sir|madam|brother|sister|son|friend|mother|father|uncle|aunt|grandmother|grandfather|doctor|headmaster)$/i;
export type MarkedPoint = Point & { ok: boolean; /** The same place as the learner left it. */ given: string };
export type Stray = { at: number; word: string; given: string };

/** Marks a whole answer: each place right or not, marks put where none belongs, and words that were lost. */
export function markMarks(text: string, answer: string): { points: MarkedPoint[]; strays: Stray[]; lost: number } {
  const all = words(text, true);
  const mine = words(answer.slice(0, 4000), false);
  const to = align(all, mine);
  const points = pointsOf(text);
  const got = (i: number) => (to[i] === null || to[i] === undefined ? null : mine[to[i]!]);
  const marked = points.map((p): MarkedPoint => {
    const w = all[p.at];
    const g = got(p.at);
    if (!g) return { ...p, ok: false, given: "" };
    const next = all[p.at + 1];
    const gn = got(p.at + 1);
    switch (p.kind) {
      case "open":
        return { ...p, ok: g.pre && upper(g.core) === upper(w.core), given: show({ ...g, post: [], closed: false }) };
      case "start":
      case "name":
        return { ...p, ok: upper(g.core), given: g.core };
      case "apos":
        return { ...p, ok: g.core.toLowerCase() === w.core.toLowerCase(), given: g.core };
      case "close":
        return { ...p, ok: g.closed && !g.late, given: show({ ...g, pre: false }) };
      default: {
        const free = w.post.includes(g.post[0]) && g.post.length === 1;
        const joins = p.kind !== "tag" && !w.closed && !!next && !next.pre && !next.label && w.post[0] !== ",";
        // After . ? ! the next word starts big; a comma allowed in its place leaves it small.
        const capital = !joins || g.post[0] === "," || (!!gn && upper(gn.core));
        return { ...p, ok: free && capital, given: show({ ...g, pre: false, closed: false, late: false }, joins ? (gn ?? undefined) : undefined) };
      }
    }
  });
  const strays: Stray[] = [];
  all.forEach((w, i) => {
    const g = got(i);
    if (!g) return;
    const prev = all[i - 1];
    const extra = (g.post.length > 0 && w.post.length === 0) || (g.closed && !w.closed) || (g.pre && !w.pre) || (g.core.includes("'") && !w.core.includes("'")) || (upper(g.core) && !upper(w.core) && !EITHER.test(w.core) && !(prev && prev.post.length > 1));
    if (extra) strays.push({ at: i, word: show({ ...w, post: w.free ? [] : w.post }), given: show(g) });
  });
  return { points: marked, strays, lost: all.filter((_, i) => to[i] === null).length };
}

/*
 * The board's question: "There are ten errors in the use of punctuation marks in the following text. Rewrite the text correcting the
 * errors." (0.5 x 10). The text is printed with its capitals and most of its marks; ten places are spoilt, always the same ones.
 */
export const ERRORS = 10;
const CAPITALS: MarkKind[] = ["start", "name"];

/** Which places of a text (their numbers in pointsOf) are spoilt: of every kind of mark in turn, both ends of a speech together, capitals only when the marks run out. */
export function errorsOf(text: string, count = ERRORS): number[] {
  const points = pointsOf(text);
  // The same text always gives the same errors, and the next text other ones.
  let seed = [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  const roll = (n: number) => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, (seed >>> 8) % n);
  const piles = new Map<string, number[][]>();
  const pile = (k: string, x: number[]) => piles.set(k, [...(piles.get(k) ?? []), x]);
  points.forEach((p, i) => {
    if (p.kind === "close") return;
    const shut = p.kind === "open" ? points.findIndex((q, j) => j > i && q.kind === "close") : -1;
    pile(CAPITALS.includes(p.kind) ? "capital" : p.kind, shut > 0 ? [i, shut] : [i]);
  });
  const order = [...piles.keys()].filter((k) => k !== "capital").sort();
  const out: number[] = [];
  const draw = (k: string) => {
    const left = piles.get(k)!;
    const x = left.length ? left.splice(roll(left.length), 1)[0] : null;
    if (x && out.length + x.length <= count) out.push(...x);
  };
  while (out.length < count && order.some((k) => piles.get(k)!.length)) for (const k of order) draw(k);
  while (out.length < count && piles.get("capital")?.length) draw("capital");
  return out.sort((a, b) => a - b);
}

/** The text as the paper prints it, with its ten errors: a mark left out, now and then a full stop where another mark belongs. */
export function spoilt(text: string, count = ERRORS): string {
  const points = pointsOf(text);
  const bad = new Map<number, Set<MarkKind>>();
  for (const i of errorsOf(text, count)) bad.set(points[i].at, (bad.get(points[i].at) ?? new Set()).add(points[i].kind));
  return words(text, true)
    .map((w, i) => {
      const b = bad.get(i);
      const has = (k: MarkKind) => !!b?.has(k);
      let core = has("apos") ? w.core.replace(/'/g, "") : w.core;
      if (has("start") || has("name")) core = core[0].toLowerCase() + core.slice(1);
      const mark = b && [...b].some((k) => !["open", "close", "apos", "start", "name"].includes(k)) ? (has("ask") && (i + text.length) % 3 === 0 ? "." : "") : (w.post[0] ?? "");
      return `${w.label && i ? "\n" : i ? " " : ""}${w.pre && !has("open") ? "“" : ""}${core.replace(/'/g, "’")}${mark}${w.closed && !has("close") ? "”" : ""}`;
    })
    .join("");
}

/** Marks an answer to it: only the ten places count, and what was right on paper but is not in the answer is told apart. */
export function markErrors(text: string, answer: string, count = ERRORS): { points: MarkedPoint[]; strays: Stray[]; lost: number } {
  const r = markMarks(text, answer);
  const asked = new Set(errorsOf(text, count));
  const broken = r.points.flatMap((p, i): Stray[] => (asked.has(i) || p.ok || !p.given ? [] : [{ at: p.at, word: p.right, given: p.given }]));
  return { points: r.points.filter((_, i) => asked.has(i)), strays: [...r.strays, ...broken].sort((a, b) => a.at - b.at), lost: r.lost };
}

/** One sentence answered with its marks: right when every place is, and nothing is put where it does not belong. */
export function sameMarks(right: string, answer: string): boolean {
  const r = markMarks(right, answer);
  return r.points.every((p) => p.ok) && !r.strays.length && !r.lost;
}

/* The touch board (components/eng2/marks-board.tsx): the same answer as a list of words with their marks. */
export type BoardWord = { w: string; /** Which way the apostrophe stands (an index into aposForms), 0 none. */ apos: number; cap: boolean; pre: boolean; post: string; close: boolean; /** Who speaks: shown at the start of a line, not to be touched. */ label?: boolean };
export const boardOf = (raw: string): BoardWord[] => words(raw, false).map((x) => bare(x.core)).map((w) => ({ w, apos: 0, cap: false, pre: false, post: "", close: false }));
/** The ways an apostrophe can stand in a word: "dont": dont, don't, … */
export const aposForms = (w: string): string[] => [w, ...(w.length > 1 ? [`${w.slice(0, -1)}'${w.slice(-1)}`] : []), ...(w.length > 3 && /(ll|ve|re)$/.test(w) ? [`${w.slice(0, -2)}'${w.slice(-2)}`] : []), ...(/s$/.test(w) && w.length > 2 ? [`${w}'`] : [])];
export const boardText = (words: BoardWord[]) =>
  words
    .map((x) => {
      const f = aposForms(x.w)[x.apos] ?? x.w;
      return `${x.pre ? '"' : ""}${x.cap ? f[0].toUpperCase() + f.slice(1) : f}${x.post}${x.close ? '"' : ""}`;
    })
    .join(" ");
/** What was typed, back on the board; null when its words are not those of the passage (`raw`: as it is printed, with or without marks). */
export function boardFrom(raw: string, text: string): BoardWord[] | null {
  const mine = words(text, false);
  const own = words(raw, false).map((w) => bare(w.core));
  if (mine.length !== own.length) return null;
  const out: BoardWord[] = [];
  for (const [i, w] of own.entries()) {
    const m = mine[i];
    if (bare(m.core) !== w) return null;
    out.push({ w, label: m.label, apos: Math.max(0, aposForms(w).indexOf(m.core.toLowerCase())), cap: upper(m.core), pre: m.pre, post: m.post[0] ?? "", close: m.closed });
  }
  return out;
}
/** The API takes short pieces: a long answer is sent in pieces and joined there. */
export const packText = (s: string) => s.match(/[\s\S]{1,240}/g) ?? [];
