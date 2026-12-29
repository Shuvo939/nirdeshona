import type { Chapter, Lesson } from "@/lib/ict/types";

import { lessonKeyIn, slimUnits, type KitContent, type KitDef } from "./content";
import { lessonEntries } from "./search";
import { sheetPiece } from "./sheet";

/** A course whose texts are still in the code (HSC ICT, until docs/SCALE_BUILD.md PR 5b), and the texts a course's files are made from. */
export function codeCourse(def: KitDef, units: Chapter[]): KitContent {
  let texts: Map<string, Lesson> | null = null;
  const at = (key: string) => {
    texts ??= new Map(units.flatMap((u) => u.lessons.map((l) => [lessonKeyIn(def.kit, u, l), l])));
    const l = texts.get(key);
    if (!l) throw new Error(`${def.kit.id}: no lesson ${key}`);
    return l;
  };
  return {
    ...def,
    units: slimUnits(def.kit, units, def.board),
    lesson: async (key) => {
      const { objectives, blocks, mistakes, task } = at(key);
      return { objectives, blocks, ...(mistakes ? { mistakes } : {}), ...(task ? { task } : {}) };
    },
    checks: async (key) => at(key).checks,
    bank: async (n) => {
      const u = units.find((x) => x.n === n);
      return { ...(u?.cq ? { cq: u.cq } : {}), ...(u?.short ? { short: u.short } : {}) };
    },
    entries: async () => lessonEntries(def.kit, units),
    sheet: async () => Object.fromEntries(units.flatMap((u) => u.lessons.map((l) => [lessonKeyIn(def.kit, u, l), sheetPiece(l.blocks)]))),
  };
}
