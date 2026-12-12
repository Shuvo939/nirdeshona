import { describe, expect, it } from "vitest";

import { drawBySections } from "../draw";
import { pickForSection, TEMPLATES, totals, type Difficulty } from "./rules";

const seq = (seed: number) => {
  let i = seed;
  return () => ((i = (i * 9301 + 49297) % 233280), i / 233280);
};
const pool = (e: number, m: number, h: number) =>
  [...Array(e)].map((_, i) => ({ id: `e${i}`, difficulty: "easy" as Difficulty })).concat(
    [...Array(m)].map((_, i) => ({ id: `m${i}`, difficulty: "medium" as Difficulty })),
    [...Array(h)].map((_, i) => ({ id: `h${i}`, difficulty: "hard" as Difficulty })),
  );

describe("templates", () => {
  it("BCS preliminary adds up to 200 marks", () => {
    const bcs = TEMPLATES.find((t) => t.key === "bcs-preliminary")!;
    expect(totals(bcs.sections)).toEqual({ questions: 200, marks: 200 });
    expect(bcs.negativePerWrong).toBe(0.5);
  });
  it("every template has unique keys and at least one section", () => {
    expect(new Set(TEMPLATES.map((t) => t.key)).size).toBe(TEMPLATES.length);
    expect(TEMPLATES.every((t) => t.sections.length > 0)).toBe(true);
  });
});

describe("pickForSection", () => {
  it("follows the mix", () => {
    const got = pickForSection(pool(20, 20, 20), 10, { easy: 30, medium: 50, hard: 20 }, new Set(), seq(1));
    const by = (d: string) => got.filter((q) => q.difficulty === d).length;
    expect([by("easy"), by("medium"), by("hard")]).toEqual([3, 5, 2]);
  });
  it("fills a short difficulty from the others and never repeats", () => {
    const got = pickForSection(pool(10, 10, 1), 10, { easy: 0, medium: 0, hard: 100 }, new Set(), seq(2));
    expect(got).toHaveLength(10);
    expect(new Set(got.map((q) => q.id)).size).toBe(10);
    expect(got.filter((q) => q.difficulty === "hard")).toHaveLength(1);
  });
  it("skips questions another section took and returns what exists", () => {
    const got = pickForSection(pool(3, 0, 0), 5, null, new Set(["e0"]), seq(3));
    expect(got.map((q) => q.id).sort()).toEqual(["e1", "e2"]);
  });
});

describe("drawBySections", () => {
  const paper = [...Array(9)].map((_, i) => ({ id: `q${i}`, section: i < 6 ? 0 : 1 as number | null }));
  it("draws each section's share, sections in order", () => {
    const got = drawBySections(paper, [2, 1], 3, true, seq(4));
    expect(got).toHaveLength(3);
    expect(got.slice(0, 2).every((q) => q.section === 0)).toBe(true);
    expect(got[2].section).toBe(1);
  });
  it("always asks questions added by hand, and falls back without sections", () => {
    expect(drawBySections([...paper, { id: "x", section: null }], [1, 1], 2, false, seq(5)).map((q) => q.id)).toContain("x");
    const plain = paper.map((q) => ({ ...q, section: null }));
    expect(drawBySections(plain, [1, 1], 4, false, seq(6))).toHaveLength(4);
    expect(drawBySections(paper, null, null, false)).toHaveLength(9);
  });
});
