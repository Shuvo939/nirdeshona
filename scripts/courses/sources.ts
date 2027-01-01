import { codeCourse } from "../../src/lib/course-kit/code-course";
import type { KitDef } from "../../src/lib/course-kit/content";
import type { KitId } from "../../src/lib/course-kit/kit";
import type { SetItem, SetPaper, SetUse } from "../../src/lib/course-kit/sets";
import { ENG1 } from "../../src/lib/eng1/kit";
import { allSets as eng1Sets, ENG1_ITEMS, ENG1_UNITS } from "../../src/lib/eng1/source";
import { ENG2 } from "../../src/lib/eng2/kit";
import { MODEL_TOPICS } from "../../src/lib/eng2/content/models";
import { allSets, ENG2_UNITS, paperOf, SET_ITEMS, setKey, setSlug, WRITE_ITEMS, writePaper } from "../../src/lib/eng2/source";
import type { SetSource } from "../../src/lib/eng2/set-text";
import { CHAPTERS } from "../../src/lib/ict/content";
import { CHALLENGES } from "../../src/lib/ict/content/challenges";
import { ICT } from "../../src/lib/ict/kit";
import type { BoardQ, Challenge, Chapter } from "../../src/lib/ict/types";
import { build as boardQuestions } from "../ict/board.mjs";
import { ictItems } from "../ict/sets";

/*
 * Where the texts of each course are written. This is the only list a new course has to join to get its files; what it gives is the
 * same for every course: units with lessons and, when it has them, practice sets (each with its paper and what marking needs).
 */
export type Source = {
  def: KitDef;
  units: Chapter[];
  /** Real board questions, by lesson. */
  board?: Record<string, BoardQ[]>;
  challenges?: Challenge[];
  items: (SetItem & { sets: { slug: string; key: string; title: string; level: 1 | 2 | 3; use?: SetUse; unit?: number; paper: SetPaper; answers: unknown }[] })[];
};

/** How many sets of an item are kept for the checks: the last ones, at the board's own level; of the long pieces of writing three. */
const KEPT = { sets: 5, write: 3 };
const kept = (item: SetItem, i: number, all: number): { use?: SetUse } => (item.checkOnly || i >= all - (item.write ? KEPT.write : KEPT.sets) ? { use: "check" } : {});
/** In no list and no check: only the model tests use it. */
const MODEL: { use?: SetUse } = { use: "model" };
const eng2Set = (item: SetItem, s: SetSource) => ({ slug: setSlug(item, s), key: setKey(item, s), title: s.title, level: s.level, paper: paperOf(item, s), answers: s });

export const SOURCES: Partial<Record<KitId, () => Source>> = {
  ict: () => ({ def: ICT, units: CHAPTERS, items: ictItems(), board: boardQuestions() as Record<string, BoardQ[]>, challenges: CHALLENGES }),
  eng2: () => ({ def: ENG2, units: ENG2_UNITS, items: SET_ITEMS.map(({ sets, ...item }) => ({ ...item, sets: allSets({ ...item, sets }).map((s, i) => ({ ...eng2Set(item, s), ...(i < sets.length ? kept(item, i, sets.length) : MODEL) })) })).concat(WRITE_ITEMS.map(({ sets, ...item }) => ({ ...item, sets: [...sets, ...MODEL_TOPICS[item.id]].map((t, i) => ({ slug: setSlug(item, t), key: setKey(item, t), title: t.title, level: t.level, ...(i < sets.length ? kept(item, i, sets.length) : MODEL), paper: writePaper(item, t), answers: t })) })) as never) }),
  eng1: () => ({
    def: ENG1,
    units: ENG1_UNITS,
    items: ENG1_ITEMS.map((x) => ({ ...x.item, sets: eng1Sets(x).map(({ s, slug, key, paper, unit }, i) => ({ slug, key, title: s.title, level: s.level, paper, answers: s, ...(i < x.sets.length ? kept(x.item, i, x.sets.length) : unit ? { use: "check" as const, unit } : MODEL) })) })),
  }),
};

/** The course as it would be if its texts were in the code: what its files are made from, and what they are compared with in tests. */
export const written = (s: Source) => codeCourse(s.def, s.units, s);
