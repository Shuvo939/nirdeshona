import { describe, expect, it } from "vitest";

import { certKind, EntryInput, issueReadyAt, normalizePhone, ordinal, rankRows, registrationOpen } from "./competition-rules";

describe("normalizePhone", () => {
  it("accepts local, +880, 880 and Bengali digits", () => {
    expect(normalizePhone("01712-345678")).toBe("01712345678");
    expect(normalizePhone("+880 1712 345678")).toBe("01712345678");
    expect(normalizePhone("8801912345678")).toBe("01912345678");
    expect(normalizePhone("০১৭১২৩৪৫৬৭৮")).toBe("01712345678");
  });
  it("rejects wrong numbers", () => {
    expect(normalizePhone("01212345678")).toBeNull();
    expect(normalizePhone("0171234567")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
});

describe("EntryInput", () => {
  it("cleans the fields", () => {
    const r = EntryInput.parse({ fullName: "  Rahim   Uddin ", phone: "+8801712345678", institution: "Dhaka College", grade: " " });
    expect(r).toEqual({ fullName: "Rahim Uddin", phone: "01712345678", institution: "Dhaka College", grade: null });
  });
  it("refuses a bad phone or empty name", () => {
    expect(EntryInput.safeParse({ fullName: "Rahim", phone: "123", institution: "Dhaka College" }).success).toBe(false);
    expect(EntryInput.safeParse({ fullName: " ", phone: "01712345678", institution: "Dhaka College" }).success).toBe(false);
  });
});

describe("ranking", () => {
  it("orders by score then time and shares ties", () => {
    const r = rankRows([
      { userId: "a", score: 8, timeMs: 500 },
      { userId: "b", score: 9, timeMs: 900 },
      { userId: "c", score: 8, timeMs: 500 },
      { userId: "d", score: 8, timeMs: 400 },
    ]);
    expect(r.map((x) => [x.userId, x.rank])).toEqual([["b", 1], ["d", 2], ["a", 3], ["c", 3]]);
  });
  it("merit is the top N (ties at the edge included)", () => {
    expect(certKind(10, 10)).toBe("merit");
    expect(certKind(11, 10)).toBe("participation");
  });
  it("ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
  });
});

describe("windows", () => {
  const e = { mode: "live", competition: true, status: "scheduled", endsAt: new Date("2026-12-20T10:00:00Z"), durationMinutes: 30 };
  it("registration closes at the window end", () => {
    expect(registrationOpen(e, new Date("2026-12-20T09:59:00Z"))).toBe(true);
    expect(registrationOpen(e, new Date("2026-12-20T10:00:00Z"))).toBe(false);
    expect(registrationOpen({ ...e, competition: false }, new Date("2026-12-19T00:00:00Z"))).toBe(false);
  });
  it("certificates after the last attempt can end", () => {
    expect(issueReadyAt(e)?.toISOString()).toBe("2026-12-20T10:45:00.000Z");
  });
});
