import type { Block, Chapter } from "../../types";

import { more1 } from "./ch1";
import { more2 } from "./ch2";
import { more3 } from "./ch3";
import { more4 } from "./ch4";
import { more5 } from "./ch5";
import { more6 } from "./ch6";
import type { ChapterMore } from "./types";

const MORE: Record<number, ChapterMore> = { 1: more1, 2: more2, 3: more3, 4: more4, 5: more5, 6: more6 };

/** Drawn figures placed in lessons (after the lesson's own lead blocks): chapter → lesson → figures. */
const FIGS: Record<number, Record<string, Block[]>> = {
  1: {
    "global-village": [{ t: "figure", fig: "global-village" }],
    "vr-ai-robotics": [{ t: "figure", fig: "vr-loop" }],
    "modern-tech": [{ t: "figure", fig: "biometric" }],
    "ethics-cyber": [{ t: "figure", fig: "phishing" }],
  },
  2: { "ip-addressing": [{ t: "figure", fig: "ip-bits", props: { ip: "192.168.1.10", prefix: 24 } }] },
  3: {
    conversion: [{ t: "figure", fig: "division-ladder", props: { n: 25, base: 2 } }],
    "binary-arithmetic": [{ t: "figure", fig: "binary-add", props: { a: "1011", b: "0110" } }],
    codes: [{ t: "figure", fig: "ascii" }],
    "boolean-algebra": [{ t: "figure", fig: "venn" }],
    "logic-gates": [{ t: "figure", fig: "gates" }],
  },
  4: {
    "website-basics": [{ t: "figure", fig: "site-structures" }],
    tables: [{ t: "figure", fig: "table-span" }],
    "forms-css": [{ t: "figure", fig: "box-model" }],
    publishing: [{ t: "figure", fig: "dns" }],
  },
  5: {
    "algorithm-flowchart": [{ t: "figure", fig: "flow-larger" }],
    "c-basics": [{ t: "figure", fig: "memory-cells" }],
    operators: [{ t: "figure", fig: "expr-tree" }],
    loops: [{ t: "figure", fig: "loop-cycle" }],
    arrays: [{ t: "figure", fig: "array-cells" }],
    functions: [{ t: "figure", fig: "function-call" }],
  },
  6: {
    "database-basics": [{ t: "figure", fig: "table-anatomy" }],
    "sql-select": [{ t: "figure", fig: "query-filter" }],
    "sort-index-security": [{ t: "figure", fig: "index-pointer" }],
  },
};

/** A chapter with its lessons' extra teaching blocks and questions merged in. */
export function withMore(c: Chapter): Chapter {
  const m = MORE[c.n] ?? {};
  return {
    ...c,
    lessons: c.lessons.map((l) => {
      const x = m[l.slug] ?? {};
      const figs = FIGS[c.n]?.[l.slug] ?? [];
      if (!m[l.slug] && !figs.length) return l;
      const [first, ...rest] = l.blocks;
      return { ...l, blocks: [...(first ? [first] : []), ...(x.lead ?? []), ...figs, ...rest, ...(x.tail ?? [])], checks: [...l.checks, ...(x.checks ?? [])] };
    }),
  };
}

/** Lesson slugs the extras name that no chapter has (a typo would silently drop them). */
export function strayMore(chapters: Chapter[]): string[] {
  const named = [...Object.entries(MORE).map(([n, m]) => [n, Object.keys(m)] as const), ...Object.entries(FIGS).map(([n, m]) => [n, Object.keys(m)] as const)];
  return named.flatMap(([n, slugs]) => slugs.filter((slug) => !chapters.find((c) => c.n === Number(n))?.lessons.some((l) => l.slug === slug)).map((s) => `ch${n}/${s}`));
}

