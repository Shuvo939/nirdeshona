import { questionProblems } from "../questions";
import { describe, expect, it } from "vitest";

import { CHALLENGES } from "./challenges";
import { FLOWS } from "../flowcharts";
import { ALL_LESSONS, byKey, CHAPTERS } from "./index";

describe("HSC ICT content", () => {
  it("has six chapters with unique slugs and well-formed lessons", () => {
    expect(CHAPTERS.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6]);
    const keys = ALL_LESSONS.map((l) => l.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const { lesson, key } of ALL_LESSONS) {
      expect(lesson.objectives.length, key).toBeGreaterThan(0);
      expect(lesson.checks.length, key).toBeGreaterThanOrEqual(2);
      for (const c of lesson.checks) expect(questionProblems(c), `${key}: ${c.q}`).toEqual([]);
      for (const p of lesson.prereq ?? []) expect(byKey(p), `${key} → ${p}`).not.toBeNull();
    }
  });
  it("merges every extra into an existing lesson and draws only known figures", async () => {
    const { strayMore } = await import("./more");
    const { RAW_CHAPTERS } = await import("./index");
    expect(strayMore(RAW_CHAPTERS)).toEqual([]);
    const { FIGURE_IDS } = await import("../../../components/ict/figures/ids");
    for (const { lesson, key } of ALL_LESSONS) for (const b of lesson.blocks) if (b.t === "figure") expect(FIGURE_IDS, key).toContain(b.fig);
  });
  it("uses only pictures the library draws", async () => {
    const { PICTURE_IDS } = await import("../../../components/ict/pictures-ids");
    for (const { lesson, key } of ALL_LESSONS) for (const b of lesson.blocks) if (b.t === "pics") for (const it of b.items) expect(PICTURE_IDS, key).toContain(it.pic);
  });
  it("has runnable flowcharts and challenges with tests", () => {
    const f = FLOWS["sum-n"].run({ n: 3 });
    expect(f.at(-2)?.out).toBe("sum = 6");
    expect(FLOWS.gcd.run({ a: 48, b: 36 }).at(-2)?.out).toBe("গসাগু = 12");
    expect(FLOWS.celsius.run({ C: 37 }).at(-2)?.out).toBe("F = 98.6");
    expect(new Set(CHALLENGES.map((c) => c.key)).size).toBe(CHALLENGES.length);
    for (const c of CHALLENGES) {
      expect(c.tests.length + (c.checks?.length ?? 0), c.key).toBeGreaterThan(0);
      expect(c.hints.length, c.key).toBeGreaterThan(0);
      expect(c.solution, c.key).not.toBe(c.starter);
    }
  });
});
