import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { progress, PROGRESS_UPDATED } from "./progress";

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

describe("who runs the site is not told for now", () => {
  /* Shuvo, 1 January 2027: not named on the site until he says so. His account stays as any member's. */
  it("names nobody on pages, in the menus or in Disha's answers", () => {
    const hit = ["src/app", "src/components", "src/content", "src/config", "src/lib"]
      .flatMap(walk)
      .filter((f) => /\.(ts|tsx|mjs|json)$/.test(f) && !/\.test\.tsx?$/.test(f))
      .filter((f) => /জাহিদুল হক|jahidul haque/i.test(readFileSync(f, "utf8")));
    expect(hit).toEqual([]);
  }, 60_000);
});

describe("the page about the work", () => {
  it("has the same rows in both languages and a real date", () => {
    expect(Number.isNaN(Date.parse(PROGRESS_UPDATED))).toBe(false);
    for (const k of ["readyItems", "nowItems", "nextItems", "meansItems"] as const) {
      expect(progress.bn[k].length).toBeGreaterThan(0);
      expect(progress.en[k].length).toBe(progress.bn[k].length);
    }
    expect(progress.bn.readyItems.map((x) => x.href)).toEqual(progress.en.readyItems.map((x) => x.href));
  });
});
