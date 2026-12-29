/*
 * What a learner has skipped in the course: parts of a finished lesson that were never tried, lessons jumped
 * over inside a chapter, and a chapter's check left out. Pure rules, safe for the browser (no lesson text here).
 */
import { checkBeside } from "./chapter-check";
import type { Block } from "./types";

/** Things to do inside a lesson, besides its own check. Kept in ict_progress.parts once tried. */
export const PARTS = ["lab", "run", "think", "written", "board"] as const;
export type LessonPart = (typeof PARTS)[number];
/** "check" is the lesson's own test (its result is recorded with the lesson). */
export type LeftPart = LessonPart | "check";

/** The block kinds each part covers; the lesson page finds them by data-b. */
export const PART_BLOCKS: Record<Exclude<LessonPart, "board">, string[]> = { lab: ["lab"], run: ["code"], think: ["reveal", "q", "deck"], written: ["written"] };

export function partsOf(blocks: Block[], board: number): LessonPart[] {
  const has = new Set<string>(blocks.map((b) => b.t));
  return PARTS.filter((p) => (p === "board" ? board > 0 : PART_BLOCKS[p].some((t) => has.has(t))));
}

export type LeftChapter<L> = { n: number; slug: string; title: string; lessons: L[] };
export type LeftLesson = { slug: string; title: string; key: string; parts: LessonPart[] };
export type LessonState = { done: boolean; tries: number; /** null: finished before parts were recorded, so nothing is known about them. */ parts: LessonPart[] | null };

/** What is still to do in one lesson (used while reading it as well as after). */
export function partsLeft(l: LeftLesson, s: LessonState | undefined, hidden: ReadonlySet<LessonPart>): LeftPart[] {
  const known = s ? s.parts !== null : true;
  const parts: LeftPart[] = known ? l.parts.filter((p) => !hidden.has(p) && !s?.parts?.includes(p)) : [];
  return s && s.tries > 0 ? parts : [...parts, "check"];
}

export type LeftItem = { key: string; slug: string; title: string; /** Jumped over: not finished, though a later lesson of the chapter is. */ jumped: boolean; parts: LeftPart[] };
export type LeftGroup = { n: number; slug: string; title: string; items: LeftItem[]; /** The chapter is read to its end but its check was never tried. */ check: boolean };

export function findLeft(outline: LeftChapter<LeftLesson>[], state: Record<string, LessonState | undefined>, opts: { hidden?: ReadonlySet<LessonPart>; locked?: (key: string) => boolean } = {}): LeftGroup[] {
  const hidden = opts.hidden ?? new Set<LessonPart>();
  return outline
    .map((c) => {
      const open = c.lessons.filter((l) => !opts.locked?.(l.key));
      const last = open.findLastIndex((l) => state[l.key]?.done);
      const items = open.slice(0, last + 1).flatMap((l): LeftItem[] => {
        const s = state[l.key];
        const base = { key: l.key, slug: l.slug, title: l.title };
        if (!s?.done) return [{ ...base, jumped: true, parts: [] }];
        const parts = partsLeft(l, s, hidden);
        return parts.length ? [{ ...base, jumped: false, parts }] : [];
      });
      return { n: c.n, slug: c.slug, title: c.title, items, check: open.length > 0 && last === open.length - 1 && !state[checkBeside(open[0].key)]?.tries };
    })
    .filter((c) => c.items.length || c.check);
}

/** How many of each, for the summary line and badges. */
export function countLeft(groups: LeftGroup[]) {
  const items = groups.flatMap((g) => g.items);
  const jumped = items.filter((i) => i.jumped).length;
  const checks = groups.filter((g) => g.check).length;
  return { jumped, unfinished: items.length - jumped, checks, all: items.length + checks };
}
