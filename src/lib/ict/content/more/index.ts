import type { Block, Chapter } from "../../types";
import { BOARD_COUNT } from "../board";
import { deep1 } from "../deep/ch1";
import { deep2 } from "../deep/ch2";
import { deep3 } from "../deep/ch3";
import { deep4 } from "../deep/ch4";
import { deep5 } from "../deep/ch5";
import { deep6 } from "../deep/ch6";
import type { ChapterDeep } from "../deep/types";

import { more1 } from "./ch1";
import { more2 } from "./ch2";
import { more3 } from "./ch3";
import { practice1 } from "../practice/ch1";
import { practice2 } from "../practice/ch2";
import { practice3 } from "../practice/ch3";
import type { Practice } from "../practice/make";
import { plain1 } from "../plain/ch1";
import { plain2 } from "../plain/ch2";
import { plain3 } from "../plain/ch3";
import { plain4 } from "../plain/ch4";
import { plain5 } from "../plain/ch5";
import { plain6 } from "../plain/ch6";
import { withPlain, type Plain } from "../plain/types";
import { withBeyond } from "../beyond";
import type { ChapterMore } from "./types";

const MORE: Record<number, ChapterMore> = { 1: more1, 2: more2, 3: more3 };

/** The deeper part after a lesson's own text (content/ict/deep, scripts/ict/deep.mjs). */
const DEEP: Record<number, ChapterDeep> = { 1: deep1, 2: deep2, 3: deep3, 4: deep4, 5: deep5, 6: deep6 };

/** What each row of a table means, in plain words (content/ict/plain, scripts/ict/plain.mjs). */
const PLAIN: Record<number, Plain> = { 1: plain1, 2: plain2, 3: plain3, 4: plain4, 5: plain5, 6: plain6 };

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
      const deep = DEEP[c.n]?.[l.slug];
      const [first, ...rest] = l.blocks;
      return withBeyond({ ...l, blocks: withPlain([...(first ? [first] : []), ...(x.lead ?? []), ...figs, ...rest, ...(x.tail ?? []), ...(deep?.blocks ?? [])], PLAIN[c.n]?.[l.slug]), checks: [...l.checks, ...(x.checks ?? []), ...practice], ...(deep?.mistakes.length ? { mistakes: [...(l.mistakes ?? []), ...deep.mistakes] } : {}) }, `ch${c.n}/${l.slug}`);
    }),
  };
}

/** Lesson slugs the extras name that no chapter has (a typo would silently drop them). */
export function strayMore(chapters: Chapter[]): string[] {
  const named = [...Object.entries(DEEP).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.keys(BOARD_COUNT).map((k) => [k[2], [k.slice(4)]] as const), ...Object.entries(MORE).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.entries(FIGS).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.entries(PRACTICE).map(([n, m]) => [n, Object.keys(m)] as const)];
  return named.flatMap(([n, slugs]) => slugs.filter((slug) => !chapters.find((c) => c.n === Number(n))?.lessons.some((l) => l.slug === slug)).map((s) => `ch${n}/${s}`));
}

