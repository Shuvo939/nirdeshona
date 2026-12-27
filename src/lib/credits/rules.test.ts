import { describe, expect, it } from "vitest";

import { addMonths, allowanceOf, margins, priceList } from "./rules";

const at = (s: string) => new Date(`${s}+06:00`);
const PRO = { credits: 1000, trialCredits: 200 };
const sub = (from: string, days: number | null, source = "payment") => ({ id: "s", source, startsAt: at(from), endsAt: days ? new Date(at(from).getTime() + days * 86_400_000) : null });

describe("credit periods", () => {
  it("gives Free members a calendar month in Dhaka time", () => {
    const a = allowanceOf({ credits: 100, trialCredits: 0 }, null, at("2026-12-31T23:59:59"));
    expect(a).toMatchObject({ key: "free:2026-12", credits: 100, until: at("2027-01-01T00:00:00") });
    expect(allowanceOf({ credits: 100, trialCredits: 0 }, null, at("2027-01-01T00:00:00")).key).toBe("free:2027-01");
  });

  it("counts a paid plan's months from the day it was bought, not the calendar", () => {
    const s = sub("2026-12-30T10:00:00", 90);
    expect(allowanceOf(PRO, s, at("2026-12-31T10:00:00")).key).toBe("sub:s:0");
    expect(allowanceOf(PRO, s, at("2027-01-01T00:00:01")).key).toBe("sub:s:0");
    expect(allowanceOf(PRO, s, at("2027-01-30T10:00:00")).key).toBe("sub:s:1");
  });

  it("keeps the day for plans bought on the 29th to the 31st", () => {
    const start = at("2027-01-31T09:00:00");
    expect(addMonths(start, 1)).toEqual(at("2027-02-28T09:00:00"));
    expect(addMonths(start, 2)).toEqual(at("2027-03-31T09:00:00"));
    expect(addMonths(at("2028-01-30T09:00:00"), 1)).toEqual(at("2028-02-29T09:00:00"));
    // Two in the morning in Dhaka is still the day before in UTC.
    expect(addMonths(at("2027-03-31T02:00:00"), 1)).toEqual(at("2027-04-30T02:00:00"));
  });

  it("never gives more months than were bought", () => {
    const count = (days: number, from: string) => {
      const s = sub(from, days);
      const keys = new Set<string>();
      for (let d = 0; d < days; d++) keys.add(allowanceOf(PRO, s, new Date(s.startsAt.getTime() + d * 86_400_000 + 1000)).key);
      return keys.size;
    };
    for (const from of ["2027-02-01T00:00:00", "2027-01-31T12:00:00", "2027-07-15T12:00:00", "2028-02-29T12:00:00"]) {
      expect([count(30, from), count(90, from), count(180, from), count(365, from)], from).toEqual([1, 3, 6, 12]);
    }
    const feb = allowanceOf(PRO, sub("2027-02-01T00:00:00", 30), at("2027-03-02T12:00:00"));
    expect(feb).toMatchObject({ key: "sub:s:0", until: at("2027-03-03T00:00:00") });
  });

  it("gives a trial its credits once, for all of it", () => {
    const s = sub("2026-12-28T10:00:00", 14, "trial");
    expect(allowanceOf(PRO, s, at("2027-01-05T10:00:00"))).toMatchObject({ key: "trial:s", credits: 200, until: s.endsAt });
  });
});

describe("prices and margins", () => {
  it("puts the admin's prices over the built-in ones", () => {
    expect(priceList([{ action: "tutor", credits: 6 }, { action: "gone", credits: 1 }])).toMatchObject({ tutor: 6, pdf: 4, quiz10: 25 });
  });

  it("matches the plan table", () => {
    const plans = [["pro-1m", 149, 1], ["pro-3m", 429, 3], ["pro-6m", 819, 6], ["pro-1y", 1499, 12]].map(([slug, price, months]) => ({ slug: slug as string, price: price as number, months: months as number }));
    const rows = margins(plans, 1000);
    expect(rows.map((r) => [r.aiCost, Math.round(r.keeps * 10) / 10, r.discount])).toEqual([[50, 99, 0], [50, 93, 4], [50, 86.5, 8], [50, 74.9, 16]]);
    expect(rows.every((r) => !r.warn.length)).toBe(true);
    // A tenth off for a group leaves the yearly plan too thin; twice the credits cost too much.
    expect(margins(plans, 1000, 10).find((r) => r.slug === "pro-1y")!.warn).toEqual(["thin"]);
    expect(margins(plans, 2000)[0].warn).toContain("cost");
  });
});
