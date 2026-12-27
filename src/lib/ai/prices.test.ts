import { describe, expect, it } from "vitest";

import { dhakaMonthStart, estimateCost, isAlwaysOn } from "./prices";

describe("AI prices", () => {
  it("prices each model by its own list price", () => {
    expect(estimateCost("gemini-2.5-flash-lite", 1_000_000, 1_000_000)).toBeCloseTo(0.5);
    expect(estimateCost("gemini-3.1-flash-lite", 1_000_000, 0)).toBeCloseTo(0.25);
    expect(estimateCost("gemini-flash-lite-latest", 0, 1_000_000)).toBeCloseTo(2.5);
    expect(estimateCost("something-new", 1_000_000, 0)).toBeGreaterThan(0);
  });
  it("starts the month at midnight in Dhaka", () => {
    expect(dhakaMonthStart(Date.parse("2026-12-31T17:59:00Z")).toISOString()).toBe("2026-11-30T18:00:00.000Z");
    expect(dhakaMonthStart(Date.parse("2026-12-31T18:00:00Z")).toISOString()).toBe("2026-12-31T18:00:00.000Z");
  });
  it("never stops marking or moderation", () => {
    for (const f of ["grading", "moderation_text", "moderation_image"]) expect(isAlwaysOn(f)).toBe(true);
    expect(isAlwaysOn("tutor")).toBe(false);
  });
});
