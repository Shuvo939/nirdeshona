import { describe, expect, it } from "vitest";

import { daysAround, dhakaToday, pickDay, quoteDue } from "./days";

describe("quote days", () => {
  it("starts a day at midnight in Dhaka", () => {
    expect(dhakaToday(Date.parse("2026-12-28T17:59:00Z"))).toBe("2026-12-28");
    expect(dhakaToday(Date.parse("2026-12-28T18:00:00Z"))).toBe("2026-12-29");
    expect(daysAround(-1, 1, Date.parse("2026-12-31T10:00:00Z"))).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });
  it("picks today, and the nearest earlier day from an old page", () => {
    const list = ["2026-12-27", "2026-12-28", "2026-12-29"].map((day) => ({ day }));
    expect(pickDay(list, "2026-12-28")?.day).toBe("2026-12-28");
    expect(pickDay(list, "2027-01-05")?.day).toBe("2026-12-29");
    expect(pickDay([], "2026-12-28")).toBeUndefined();
  });
  it("sends once, in the chosen three hours, and never when off", () => {
    const at = new Date("2026-12-28T03:07:00Z"); // 09:07 Dhaka
    expect(quoteDue(9, at, null)).toBe(true);
    expect(quoteDue(9, at, new Date("2026-12-27T03:07:00Z"))).toBe(true);
    expect(quoteDue(9, at, new Date("2026-12-28T03:06:00Z"))).toBe(false);
    expect(quoteDue(12, at, null)).toBe(false);
    expect(quoteDue(null, at, null)).toBe(false);
  });
});
