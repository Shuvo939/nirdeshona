import { describe, expect, it } from "vitest";

import { institutionSlug, isInstStaff, pct1, roleAfterJoin } from "./rules";

describe("institution rules", () => {
  it("joins with the code's role but never moves anyone down", () => {
    expect(roleAfterJoin(null, "student")).toBe("student");
    expect(roleAfterJoin(null, "teacher")).toBe("teacher");
    expect(roleAfterJoin("student", "teacher")).toBe("teacher");
    expect(roleAfterJoin("teacher", "student")).toBeNull();
    expect(roleAfterJoin("admin", "teacher")).toBeNull();
    expect(roleAfterJoin("student", "student")).toBeNull();
  });

  it("knows who is staff", () => {
    expect(isInstStaff("admin")).toBe(true);
    expect(isInstStaff("teacher")).toBe(true);
    expect(isInstStaff("student")).toBe(false);
    expect(isInstStaff(null)).toBe(false);
  });

  it("makes slugs that keep Bangla and stay short", () => {
    expect(institutionSlug("Dhaka Residential Model College", "x7k2")).toBe("dhaka-residential-model-college-x7k2");
    expect(institutionSlug("রাজশাহী ক্যাডেট কলেজ!", "ab12")).toBe("রাজশাহী-ক্যাডেট-কলেজ-ab12");
    expect(institutionSlug("***", "ab12")).toBe("ab12");
    expect(institutionSlug("a".repeat(80), "s").length).toBeLessThanOrEqual(52);
  });

  it("rounds percentages and handles nothing graded", () => {
    expect(pct1(7, 9)).toBe(77.8);
    expect(pct1(null, 10)).toBeNull();
    expect(pct1(5, 0)).toBeNull();
  });
});
