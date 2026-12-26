import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { CHAPTERS } from "..";
import { BOARD_COUNT } from "../board";
// @ts-expect-error plain script without types
import { FILES, render } from "../../../../../scripts/ict/deep.mjs";
// @ts-expect-error plain script without types
import { build } from "../../../../../scripts/ict/board.mjs";

const unix = (s: string) => s.replace(/\r/g, "");

describe("the deeper part of lessons", () => {
  it("is up to date with content/ict/deep (node scripts/ict/deep.mjs)", () => {
    for (const f of FILES() as string[]) expect(unix(readFileSync(`src/lib/ict/content/deep/${f.replace(".txt", ".ts")}`, "utf8")) === render(f), f).toBe(true);
  });
  it("covers every lesson of a chapter it covers", () => {
    for (const f of FILES() as string[]) {
      const c = CHAPTERS.find((x) => x.n === Number(f[2]))!;
      const without = c.lessons.filter((l) => !l.blocks.some((b) => b.t === "written") || !l.blocks.some((b) => b.t === "tricks") || !l.blocks.some((b) => b.t === "exam") || !l.mistakes?.length).map((l) => l.slug);
      expect(without).toEqual([]);
    }
  });
});

describe("board questions in lessons", () => {
  it("places every board MCQ in one lesson, with four options, a right one and its paper", () => {
    const files = build() as Record<string, { options: string[]; a: number; from: string[]; why: string }[]>;
    expect(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.length]))).toEqual(BOARD_COUNT);
    for (const q of Object.values(files).flat()) {
      expect(q.options).toHaveLength(4);
      expect(q.options[q.a]).toBeTruthy();
      expect(q.from.length).toBeGreaterThan(0);
      expect(q.why).toBeTruthy();
    }
  });
});
