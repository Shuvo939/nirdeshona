import type { StudySheet } from "@/lib/ict/study-sheet";

/*
 * A chapter on one page: what its lessons say of themselves (formulas, key points, memory aids, tricks, short definitions; lib/ict/study-sheet.ts),
 * chosen so that it fits one A4 sheet. Nothing is written twice and nothing is shortened: a piece is either there whole or left out.
 */
export const NOTES_SLUG = "notes";

export type NoteLesson = { k: string; title: string; path: string; formulas: { title: string; items: string[] }[]; keys: string[]; memory: string[]; tricks: string[]; terms: { t: string; e: string; d: string }[] };
export type ChapterNotes = { lessons: NoteLesson[]; /** The print that fills one A4 page without running over it. */ pt: number };

/** The smallest print that is still easy to read, and the largest that looks right. */
const SMALL = 8;
const LARGE = 11.5;
/**
 * The page is two columns. `HIGH`: what both hold, as lines x print size; `WIDE`: letters in a line x print size (signs that take no
 * room of their own are not counted). Measured with every chapter of the three courses printed (docs/COURSES.md).
 */
const HIGH = 970;
const WIDE = 384;
/** A definition longer than this belongs to the lesson, not to a revision page. */
const LONG_TERM = 170;

/** Text set in one go: its letters, and the room around it in lines. */
type Piece = { w: number; gap?: number };
const width = (s: string) => s.replace(/[*`\u200c\u200d]|\p{M}/gu, "").length;
const lines = (list: Piece[], pt: number) => list.reduce((n, p) => n + Math.ceil((p.w * pt) / WIDE) + (p.gap ?? 0), 0);

export function notesOf(sheet: StudySheet, chapter: number, high = HIGH): ChapterNotes {
  const lessons: NoteLesson[] = Object.entries(sheet.lessons)
    .filter(([, l]) => l.c === chapter)
    .map(([k, l]) => ({ k, title: l.title, path: l.path, formulas: [], keys: [], memory: [], tricks: [], terms: [] }));
  const byKey = new Map(lessons.map((l) => [l.k, l]));
  const page: Piece[] = [];
  let used = 0;
  // A lesson's title comes with its first line.
  const named = new Set<NoteLesson>();
  const put = (l: NoteLesson, own: Piece[], add: () => void) => {
    const pieces = named.has(l) ? own : [{ w: width(l.title) * 1.15, gap: 0.9 }, ...own];
    const more = lines(pieces, SMALL);
    if ((used + more) * SMALL > high) return;
    used += more;
    page.push(...pieces);
    named.add(l);
    add();
  };
  const parts = (kind: "formula" | "keys" | "memory" | "tricks") => sheet.parts.filter((p) => p.kind === kind && byKey.has(p.k));
  // The most useful first; every lesson gets its first line of a kind before any lesson gets a second one.
  const turns = <T,>(list: { k: string; items: T[] }[], add: (l: NoteLesson, x: T) => unknown, text: (x: T) => string, most = 99) => {
    const queue = new Map<string, T[]>();
    for (const p of list) queue.set(p.k, [...(queue.get(p.k) ?? []), ...p.items]);
    for (let i = 0; i < most; i++) for (const [k, items] of queue) if (i < items.length) put(byKey.get(k)!, [{ w: width(text(items[i])) + 2 }], () => add(byKey.get(k)!, items[i]));
  };
  const self = (s: string) => s;
  for (const p of parts("formula")) put(byKey.get(p.k)!, [...(p.title ? [{ w: width(p.title) }] : []), ...p.items.map((x) => ({ w: width(x) * 1.15 + 2 })), { w: 0, gap: 0.6 }], () => byKey.get(p.k)!.formulas.push({ title: p.title, items: p.items }));
  const terms = sheet.terms.filter((t) => byKey.has(t.k) && width(t.d) <= LONG_TERM).map((t) => ({ k: t.k, items: [t] }));
  const addTerm = (l: NoteLesson, t: (typeof sheet.terms)[number]) => void l.terms.push({ t: t.t, e: t.e, d: t.d });
  const termText = (t: (typeof sheet.terms)[number]) => `${t.t} (${t.e}): ${t.d}`;
  // A lesson with no formula, key point or memory aid has its one line before the others get more.
  const rich = new Set([...parts("formula"), ...parts("keys"), ...parts("memory")].map((p) => p.k));
  const plain = <T extends { k: string }>(list: T[]) => list.filter((p) => !rich.has(p.k));
  turns(plain(parts("tricks")), (l, x) => l.tricks.push(x), self, 1);
  for (const l of named) rich.add(l.k);
  turns(plain(terms), addTerm, termText, 1);
  turns(parts("keys"), (l, x) => l.keys.push(x), self);
  turns(parts("memory"), (l, x) => l.memory.push(x), self);
  // What is there already isn't said again.
  turns(parts("tricks"), (l, x) => l.tricks.includes(x) || l.tricks.push(x), self, 1);
  turns(terms, (l, t) => l.terms.some((x) => x.t === t.t) || addTerm(l, t), termText);
  turns(parts("tricks"), (l, x) => l.tricks.includes(x) || l.tricks.push(x), self);
  let pt = LARGE;
  while (pt > SMALL && lines(page, pt) * pt > high) pt -= 0.25;
  return { lessons: lessons.filter((l) => l.formulas.length || l.keys.length || l.memory.length || l.tricks.length || l.terms.length), pt };
}
