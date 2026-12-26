import type { Block, Chapter } from "../../types";

import { more1 } from "./ch1";
import { more2 } from "./ch2";
import { more3 } from "./ch3";
import { practice1 } from "../practice/ch1";
import { practice2 } from "../practice/ch2";
import { practice3 } from "../practice/ch3";
import type { Practice } from "../practice/make";
import type { ChapterMore } from "./types";

const MORE: Record<number, ChapterMore> = { 1: more1, 2: more2, 3: more3 };

/** Extra practice, added after a lesson's other checks. */
const PRACTICE: Record<number, Practice> = { 1: practice1, 2: practice2, 3: practice3 };

/** Drawn figures placed in lessons (after the lesson's own lead blocks): chapter → lesson → figures. */
const FIGS: Record<number, Record<string, Block[]>> = {
  2: { "ip-addressing": [{ t: "figure", fig: "ip-bits", props: { ip: "192.168.1.10", prefix: 24 } }] },
};

/** A chapter with its lessons' extra teaching blocks and questions merged in. */
export function withMore(c: Chapter): Chapter {
  const m = MORE[c.n] ?? {};
  return {
    ...c,
    lessons: c.lessons.map((l) => {
      const x = m[l.slug] ?? {};
      const figs = FIGS[c.n]?.[l.slug] ?? [];
      const practice = PRACTICE[c.n]?.[l.slug] ?? [];
      if (!m[l.slug] && !figs.length && !practice.length) return l;
      const [first, ...rest] = l.blocks;
      return { ...l, blocks: [...(first ? [first] : []), ...(x.lead ?? []), ...figs, ...rest, ...(x.tail ?? [])], checks: [...l.checks, ...(x.checks ?? []), ...practice] };
    }),
  };
}

/** Lesson slugs the extras name that no chapter has (a typo would silently drop them). */
export function strayMore(chapters: Chapter[]): string[] {
  const named = [...Object.entries(MORE).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.entries(FIGS).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.entries(PRACTICE).map(([n, m]) => [n, Object.keys(m)] as const)];
  return named.flatMap(([n, slugs]) => slugs.filter((slug) => !chapters.find((c) => c.n === Number(n))?.lessons.some((l) => l.slug === slug)).map((s) => `ch${n}/${s}`));
}

