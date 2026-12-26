import { describe, expect, it } from "vitest";

import { daysLeft, DEFAULTS, pace } from "./prefs";
import { PrefsBody } from "./prefs-schema";

describe("course settings", () => {
  it("fills what is missing or wrong with the defaults", () => {
    const r = PrefsBody.parse({ settings: { spacing: "huge", daily: 99, motion: false }, marks: {} });
    expect(r.settings).toEqual({ ...DEFAULTS, motion: false });
  });
  it("takes bookmarks of lessons only", () => {
    expect(PrefsBody.safeParse({ settings: {}, marks: { "ch1/ict-concept": { tag: "hard", at: "2026-12-26" } } }).success).toBe(true);
    expect(PrefsBody.safeParse({ settings: {}, marks: { "<x>": { tag: "hard", at: "" } } }).success).toBe(false);
  });
  it("plans the lessons a day, leaving three weeks for revision when it can", () => {
    expect(daysLeft("2027-01-05", "2026-12-26")).toBe(10);
    expect(pace(100, 121)).toBe(1);
    expect(pace(140, 91)).toBe(2);
    expect(pace(30, 10)).toBe(3);
    expect(pace(5, 0)).toBe(5);
    expect(pace(0, 50)).toBe(0);
  });
});
