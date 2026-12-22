import { describe, expect, it } from "vitest";

import { monthsBetween } from "./experience-time";

describe("monthsBetween", () => {
  const now = new Date(Date.UTC(2026, 11, 22));
  it("counts both ends", () => {
    expect(monthsBetween("2025-05", "2025-05", now)).toBe(1);
    expect(monthsBetween("2025-05", "2026-12", now)).toBe(20);
  });
  it("runs to now when still going", () => {
    expect(monthsBetween("2025-05", null, now)).toBe(20);
  });
  it("is never below one, and zero for bad input", () => {
    expect(monthsBetween("2026-05", "2025-01", now)).toBe(1);
    expect(monthsBetween("x", null, now)).toBe(0);
  });
});

describe("periodLabel", () => {
  const L = { present: "Present", years: "{n} yr", months: "{n} mo" };
  const now = new Date(Date.UTC(2026, 11, 22));
  it("shows the range and length", async () => {
    const { periodLabel } = await import("./experience-time");
    expect(periodLabel("2025-05", null, "en", L, now)).toBe("May 2025 – Present · 1 yr 8 mo");
    expect(periodLabel("2025-02", "2025-02", "en", L, now)).toBe("Feb 2025 – Feb 2025 · 1 mo");
  });
});
