import { describe, expect, it } from "vitest";

import { carriedDays, perMonth, planDays, planMonths, savedPercent, termLabel, tooLong } from "./price";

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
  it("allows no plan longer than a year", () => {
    expect([p(1, "month"), p(1, "month", 12), p(1, "year"), p(0, "free")].map(tooLong)).toEqual([false, false, false, false]);
    expect([p(1, "month", 13), p(1, "year", 2), p(1, "lifetime")].map(tooLong)).toEqual([true, true, true]);
  });
  it("carries what the remaining days are worth, not their number", () => {
    const month = p(149, "month"), year = p(1499, "year");
    // Half a year left of a yearly plan is worth 749.5: 150 monthly days, not 182.
    expect(carriedDays({ days: 182.5, paidBdt: 1499, termDays: 365 }, month)).toBe(150);
    // Half a month left is worth 74.5: 18 yearly days.
    expect(carriedDays({ days: 15, paidBdt: 149, termDays: 30 }, year)).toBe(18);
    expect(carriedDays({ days: 10, paidBdt: 0, termDays: 14 }, year)).toBe(0);
    expect(carriedDays({ days: -3, paidBdt: 149, termDays: 30 }, year)).toBe(0);
    expect(carriedDays({ days: 999, paidBdt: 149, termDays: 30 }, month)).toBe(30);
  });
});
