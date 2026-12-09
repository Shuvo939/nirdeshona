import { describe, expect, it } from "vitest";

import { FEATURES, isFeature, periodKey } from "./features";

describe("periodKey", () => {
  // 2026-12-09 19:30 UTC is already 10 December 01:30 in Dhaka.
  const late = Date.UTC(2026, 11, 9, 19, 30);
  it("uses the Bangladesh calendar day", () => {
    expect(periodKey("day", late)).toBe("2026-12-10");
    expect(periodKey("day", Date.UTC(2026, 11, 9, 17, 59))).toBe("2026-12-09");
  });
  it("months and totals", () => {
    expect(periodKey("month", Date.UTC(2026, 11, 31, 18, 1))).toBe("2027-01");
    expect(periodKey("total", late)).toBe("all");
  });
});

describe("features", () => {
  it("custom quizzes keep the old free limit", () => {
    expect(FEATURES["exam.custom"]).toMatchObject({ period: "day", free: 30, live: true });
    expect(isFeature("exam.custom")).toBe(true);
    expect(isFeature("nope")).toBe(false);
  });
});
