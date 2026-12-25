import type { Chapter } from "../../types";

import { more1 } from "./ch1";
import { more2 } from "./ch2";
import { more3 } from "./ch3";
import { more4 } from "./ch4";
import { more5 } from "./ch5";
import { more6 } from "./ch6";
import type { ChapterMore } from "./types";

const MORE: Record<number, ChapterMore> = { 1: more1, 2: more2, 3: more3, 4: more4, 5: more5, 6: more6 };

/** A chapter with its lessons' extra teaching blocks and questions merged in. */
export function withMore(c: Chapter): Chapter {
  const m = MORE[c.n] ?? {};
  return {
    ...c,
    lessons: c.lessons.map((l) => {
      const x = m[l.slug];
      if (!x) return l;
      const [first, ...rest] = l.blocks;
      return { ...l, blocks: [...(first ? [first] : []), ...(x.lead ?? []), ...rest, ...(x.tail ?? [])], checks: [...l.checks, ...(x.checks ?? [])] };
    }),
  };
}

/** Lesson slugs the extras name that no chapter has (a typo would silently drop them). */
export function strayMore(chapters: Chapter[]): string[] {
  return Object.entries(MORE).flatMap(([n, m]) => Object.keys(m).filter((slug) => !chapters.find((c) => c.n === Number(n))?.lessons.some((l) => l.slug === slug)).map((s) => `ch${n}/${s}`));
}
