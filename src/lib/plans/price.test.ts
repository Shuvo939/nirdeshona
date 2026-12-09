import { describe, expect, it } from "vitest";

import { perMonth, planDays, planMonths, savedPercent, termLabel } from "./price";

const p = (priceBdt: number, interval: "month" | "year" | "free" | "lifetime", intervalCount = 1, compareBdt: number | null = null) => ({ priceBdt, interval, intervalCount, compareBdt });
const L = { perMonth: "/mo", perYear: "/yr", perMonths: "/{n} mo", perYears: "/{n} yr", once: "once" };

describe("plan prices", () => {
  it("counts months and days", () => {
    expect(planMonths(p(399, "month", 3))).toBe(3);
    expect(planMonths(p(1699, "year", 2))).toBe(24);
    expect(planMonths(p(0, "free"))).toBeNull();
    expect(planDays(p(999, "year"))).toBe(365);
    expect(planDays(p(0, "lifetime"))).toBeNull();
  });
  it("works out the monthly price and saving", () => {
    expect(perMonth(p(999, "year"))).toBe(83);
    expect(perMonth(p(0, "free"))).toBeNull();
    expect(savedPercent(p(999, "year", 1, 1788))).toBe(44);
    expect(savedPercent(p(149, "month"))).toBe(0);
    expect(savedPercent(p(500, "month", 1, 400))).toBe(0);
  });
  it("labels the term", () => {
    const n = String;
    expect(termLabel(p(1, "month"), L, n)).toBe("/mo");
    expect(termLabel(p(1, "month", 6), L, n)).toBe("/6 mo");
    expect(termLabel(p(1, "year", 4), L, n)).toBe("/4 yr");
    expect(termLabel(p(1, "free"), L, n)).toBe("");
  });
});
