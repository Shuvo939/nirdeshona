import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parse, render } from "../../../../../scripts/ict/plain.mjs";
import { CHAPTERS } from "..";
import { plainCount, plainKeys } from "./types";

/* The explanations under table rows: in step with their text, and one for every row of a table that exists. */
describe.each(CHAPTERS.map((c) => [c.n, c] as const))("chapter %i", (n, c) => {
  const file = `content/ict/plain/ch${n}.txt`;
  it.skipIf(!existsSync(file))("is in step and fits its tables", () => {
    const data = parse(readFileSync(file, "utf8"), file) as Record<string, Record<string, string[]>>;
    expect(readFileSync(`src/lib/ict/content/plain/ch${n}.ts`, "utf8").replace(/\r\n/g, "\n")).toBe(render(n, data));
    const wrong: string[] = [];
    for (const [slug, tables] of Object.entries(data)) {
      const blocks = c.lessons.find((l) => l.slug === slug)?.blocks ?? [];
      const keys = plainKeys(blocks);
      for (const [k, why] of Object.entries(tables)) {
        const b = blocks[keys.indexOf(k)];
        const rows = b ? plainCount(b) : 0;
        if (rows !== why.length) wrong.push(`${slug} ${k}: ${why.length} lines for ${rows} rows`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
