import type { BoardQ, Challenge, Chapter, Lesson } from "@/lib/ict/types";

import { lessonKeyIn, slimChallenge, slimUnits, type KitContent, type KitDef } from "./content";
import { challengeEntries, lessonEntries } from "./search";
import { sheetPiece } from "./sheet";

/** A course with its texts in hand: what its files are made from and compared with (scripts/courses). Never imported by the site. */
export function codeCourse(def: KitDef, units: Chapter[], { board = {}, challenges = [] }: { board?: Record<string, BoardQ[]>; challenges?: Challenge[] } = {}): KitContent {
  let texts: Map<string, Lesson> | null = null;
  const at = (key: string) => {
    texts ??= new Map(units.flatMap((u) => u.lessons.map((l) => [lessonKeyIn(def.kit, u, l), l])));
    const l = texts.get(key);
    if (!l) throw new Error(`${def.kit.id}: no lesson ${key}`);
    return l;
  };
  return {
    ...def,
    units: slimUnits(def.kit, units, board),
    challenges: challenges.map(slimChallenge),
    lesson: async (key) => {
      const { objectives, blocks, mistakes, task } = at(key);
      return { objectives, blocks, ...(mistakes ? { mistakes } : {}), ...(task ? { task } : {}) };
    },
    checks: async (key) => at(key).checks,
    board: async (key) => board[key] ?? [],
    challenge: async (key) => {
      const c = challenges.find((x) => x.key === key);
      if (!c) throw new Error(`${def.kit.id}: no challenge ${key}`);
      return c;
    },
    bank: async (n) => {
      const u = units.find((x) => x.n === n);
      return { ...(u?.cq ? { cq: u.cq } : {}), ...(u?.short ? { short: u.short } : {}) };
    },
    entries: async () => [...lessonEntries(def.kit, units), ...challengeEntries(def.kit, challenges)],
    sheet: async () => Object.fromEntries(units.flatMap((u) => u.lessons.map((l) => [lessonKeyIn(def.kit, u, l), sheetPiece(l.blocks)]))),
  };
}
