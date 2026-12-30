import { describe, expect, it } from "vitest";

import { noteIn, runs, type Note, dateIn, dayFrom, dayOf, gregorian, hijri, hijriStart, ics, lengthOf, LIST, monthOf, specials, startOf, step, weekday, ymdOf, YEARS } from "./calendar";

const day = (s: string) => dayFrom(s)!;

describe("three calendars side by side", () => {
  it("knows the day, its Bangla date and its Hijri date in Bangladesh", () => {
    expect(weekday(day("2027-01-01"))).toBe(5);
    expect(dateIn("bn", day("2027-04-14"))).toEqual({ y: 1434, m: 0, d: 1 });
    // The dates of the government's own list for 2027.
    expect(hijri(day("2027-03-10"))).toEqual({ y: 1448, m: 9, d: 1 });
    expect(hijri(day("2027-05-17"))).toEqual({ y: 1448, m: 11, d: 10 });
    expect(hijri(day("2027-06-16"))).toEqual({ y: 1449, m: 0, d: 10 });
    expect(hijri(day("2027-08-15"))).toEqual({ y: 1449, m: 2, d: 12 });
    expect([dayFrom("2027-02-30"), dayFrom("x")]).toEqual([null, null]);
  });
  it("every month begins on its first day and ends where the next begins, over many years", () => {
    for (const system of ["en", "bn", "hi"] as const) {
      let k = monthOf(system, day("1995-06-01"));
      for (let i = 0; i < 600; i++) {
        const n = startOf(k);
        expect(dateIn(system, n)).toEqual({ y: k.y, m: k.m, d: 1 });
        const len = lengthOf(k);
        expect(len).toBeGreaterThanOrEqual(system === "en" ? 28 : 29);
        expect(len).toBeLessThanOrEqual(system === "hi" ? 30 : 31);
        const next = step(k, 1);
        expect(startOf(next)).toBe(n + len);
        k = next;
      }
    }
    for (const y of YEARS.hi) expect(hijri(hijriStart(y, 0))).toEqual({ y, m: 0, d: 1 });
    expect(step({ system: "en", y: 2027, m: 0 }, -1)).toEqual({ system: "en", y: 2026, m: 11 });
  });
  it("moves with the moon when the person says so", () => {
    expect(hijri(day("2027-03-10"), -2).m).toBe(8);
    expect(hijriStart(1448, 9, 0)).toBe(day("2027-03-09"));
  });
});

describe("the government's holidays of 2027", () => {
  const all = specials(2027);
  const holidays = all.filter((s) => s.kind !== "day");
  it("is the 29 days of the gazette: 15 general and 14 by order, 7 of them on a Friday or Saturday", () => {
    expect(holidays.filter((s) => s.kind === "off" || s.kind === "hills")).toHaveLength(15);
    expect(holidays.filter((s) => s.kind === "order")).toHaveLength(14);
    expect(holidays).toHaveLength(LIST.days);
    expect(holidays.filter((s) => [5, 6].includes(weekday(s.n)))).toHaveLength(7);
    expect(holidays.some((s) => s.guess)).toBe(false);
  });
  it("another year has its fixed days, and what the moon will bring only as a guess", () => {
    const next = specials(2028);
    expect(next.filter((s) => !s.moon && s.kind !== "day").map((s) => ymdOf(s.n).slice(5))).toEqual(["02-21", "03-26", "04-14", "05-01", "12-16", "12-25"]);
    expect(next.filter((s) => s.moon).every((s) => s.guess && gregorian(s.n).y === 2028)).toBe(true);
    expect(next.find((s) => s.en === "Eid-ul-Fitr")!.n - day("2028-02-27")).toBeLessThanOrEqual(1);
    // A year that holds two of one feast shows both.
    expect(specials(2030).filter((s) => s.en === "Ramadan begins")).toHaveLength(2);
  });
});

it("writes a file a phone's calendar can read", () => {
  const t = ics([{ n: dayOf(2027, 1, 21), title: "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস, ছুটি; সারা দেশে একসাথে পালিত হয়", yearly: true }], "ছুটি");
  expect(t).toContain("DTSTART;VALUE=DATE:20270221\r\nDTEND;VALUE=DATE:20270222\r\nRRULE:FREQ=YEARLY");
  for (const l of t.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  expect(t.replace(/\r\n /g, "")).toContain("দিবস\\, ছুটি\\; সারা");
});

describe("notes and days in a row", () => {
  it("brings a yearly note back, 29 February on the 28th", () => {
    const leap: Note = { id: "a", n: dayOf(2028, 1, 29), text: "x", yearly: true };
    expect([2027, 2028, 2029, 2032].map((y) => noteIn(leap, y)).map((n) => n && ymdOf(n))).toEqual([null, "2028-02-29", "2029-02-28", "2032-02-29"]);
    expect(noteIn({ ...leap, yearly: false }, 2029)).toBeNull();
  });
  it("joins weekends and holidays", () => {
    const eid = runs(specials(2027), 2027).find((r) => r.names.some((x) => x.en === "Eid-ul-Fitr"))!;
    expect([ymdOf(eid.from), eid.days]).toEqual(["2027-03-05", 9]);
    for (const r of runs(specials(2027), 2027)) expect(r.days).toBeGreaterThanOrEqual(3);
  });
});
