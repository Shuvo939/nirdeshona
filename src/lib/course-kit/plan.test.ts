import { describe, expect, it } from "vitest";

import { doneToday, expected, gains, inOrder, mistakesOf, routeOf, standings, todayOf, type PlanFacts, type PlanItem, type PlanRow, type PlanRows, type PlanUnit } from "./plan";

const DAY = 86400_000;
const now = Date.parse("2027-01-10T10:00:00Z");
const ago = (d: number) => new Date(now - d * DAY).toISOString();
const row = (...h: [s: number, t: number, daysAgo: number][]): PlanRow => ({ done: true, last: h.at(-1)![0], total: h.at(-1)![1], history: h.map(([s, t, d]) => ({ s, t, at: ago(d) })) });

const item = (id: string, unit: number, worth: number, n = 6): PlanItem => ({ id, name: id, unit, worth, minutes: 6, sets: Array.from({ length: n }, (_, i) => [`${id}-0${i + 1}`, `set${unit}/${id}-0${i + 1}`]) });
const unit = (n: number, worth: number, lessons = 3, minutes = 10): PlanUnit => ({ n, title: `U${n}`, worth, lessons: Array.from({ length: lessons }, (_, i) => ({ key: `m${n}/l${i}`, title: `L${n}.${i}`, minutes, href: `/m${n}/l${i}` })) });
const facts = (rows: PlanRows, x: Partial<PlanFacts> = {}): PlanFacts => ({
  units: [unit(0, 0), unit(1, 5), unit(2, 10)],
  items: [item("art", 1, 5), item("verb", 2, 10)],
  rows,
  papers: [],
  level: null,
  at: { set: (s) => `/tests/${s}`, models: "/tests", words: { href: "/lab/words", title: "words" } },
  names: { set: (n) => n, model: "model" },
  locked: () => false,
  ...x,
});

describe("mistakes come back", () => {
  it("after 1, 3 and 7 days, and go after the third right day", () => {
    const due = (...h: [number, number, number][]) => mistakesOf({ a: row(...h) }, now)[0]?.inDays;
    expect(due([3, 5, 0])).toBe(1);
    expect(due([3, 5, 1])).toBe(0);
    expect(due([3, 5, 2], [5, 5, 1])).toBe(2);
    expect(due([3, 5, 9], [5, 5, 8], [5, 5, 7])).toBe(0);
    expect(due([3, 5, 9], [5, 5, 8], [5, 5, 5], [5, 5, 1])).toBeUndefined();
  });
  it("never wrong is never asked; wrong again starts anew; right three times in one day is once", () => {
    expect(mistakesOf({ a: row([5, 5, 3]) }, now)).toEqual([]);
    expect(mistakesOf({ a: row([2, 5, 9], [5, 5, 8], [4, 5, 1]) }, now)[0]).toMatchObject({ streak: 0, inDays: 0 });
    expect(mistakesOf({ a: row([2, 5, 1], [5, 5, 0], [5, 5, 0], [5, 5, 0]) }, now)[0]).toMatchObject({ streak: 1, inDays: 3 });
  });
});

describe("marks to expect", () => {
  const items = [item("art", 1, 5), item("verb", 2, 10)];
  it("nothing is said from fewer than three sets, nor for less than half the paper", () => {
    const two = standings(items, { "set2/verb-01": row([5, 10, 2]), "set2/verb-02": row([6, 10, 1]) }, [], null);
    expect(two[1]).toMatchObject({ rate: 0.55, tries: 2, marks: null });
    expect(expected(two)).toBeNull();
    const art = standings(items, { "set1/art-01": row([5, 5, 3]), "set1/art-02": row([5, 5, 2]), "set1/art-03": row([5, 5, 1]) }, [], null);
    expect(art[0].marks!.mid).toBeLessThan(5);
    expect(expected(art)).toBeNull();
  });
  it("is a range inside what the known questions are worth, and wider with less to go on", () => {
    const rows = { "set2/verb-01": row([5, 10, 3]), "set2/verb-02": row([6, 10, 2]), "set2/verb-03": row([7, 10, 1]) };
    const e = expected(standings(items, rows, [], null))!;
    expect(e).toMatchObject({ of: 10, paper: 15 });
    expect(e.low).toBeGreaterThanOrEqual(4);
    expect(e.high).toBeLessThanOrEqual(8);
    expect(e.low).toBeLessThan(e.high);
    expect(e.missing.map((x) => x.item.id)).toEqual(["art"]);
  });
  it("written work counts by its marked papers, never by its checks; the level check only points at weak units", () => {
    const essay: PlanItem = { ...item("essay", 3, 15), write: true };
    expect(standings([essay], { "set3/essay-01": row([9, 9, 1]) }, [], null)[0]).toMatchObject({ rate: null, from: null });
    const marked = [3, 2, 1].map((d) => ({ at: ago(d), items: { essay: { score: 9, marks: 15 } } }));
    expect(standings([essay], {}, marked, null)[0]).toMatchObject({ rate: 0.6, from: "work", tries: 3 });
    expect(standings(items, {}, [], { at: ago(0), by: { 2: [1, 4] } })[1]).toMatchObject({ seen: [1, 4], from: "level", marks: null });
  });
  it("the quickest gain is marks lost for the minutes it takes", () => {
    const rows = { "set1/art-01": row([1, 5, 1]), "set2/verb-01": row([5, 10, 1]), "m1/l0": row([1, 1, 2]), "m1/l1": row([1, 1, 2]), "m1/l2": row([1, 1, 2]) };
    const g = gains(standings(items, rows, [], null), facts({}).units, rows);
    expect(g.map((x) => [x.item.id, x.lost, x.minutes])).toEqual([["art", 4, 12], ["verb", 5, 42]]);
  });
});

describe("the way to the exam", () => {
  const units = Array.from({ length: 10 }, (_, i) => unit(i, i, 5, 12)); // 600 minutes
  for (const days of [1, 2, 7, 15, 30, 60, 90, 200])
    it(`${days} days: every day is in one week, in order, and the end is for model tests`, () => {
      const r = routeOf(units, {}, days, 60)!;
      expect(r.parts.learn + r.parts.practise + r.parts.model).toBe(days);
      expect(r.weeks[0].from).toBe(1);
      expect(r.weeks.at(-1)!.to).toBe(days);
      r.weeks.forEach((w, i) => i && expect(w.from).toBe(r.weeks[i - 1].to + 1));
      expect(r.weeks.at(-1)!.phase).toBe("model");
      if (r.fits) expect(new Set(r.weeks.flatMap((w) => w.units)).size).toBe(10);
      else expect(r.needs === 0 || r.needs > 60).toBe(true);
    });
  it("with too little time what brings most marks goes first; with enough, the book's order", () => {
    expect(routeOf(units, {}, 30, 15)!.over.length).toBeGreaterThan(0);
    expect(inOrder(units, {}, false).map((x) => x.unit.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(inOrder(units, {}, true)[0].unit.n).toBe(9);
    const r = routeOf(units, {}, 10, 15)!;
    expect(r.fits).toBe(false);
    expect(r.weeks[0].units[0]).toBe(9);
  });
  it("all lessons done: nothing left to learn; no days left: no route", () => {
    const rows = Object.fromEntries(units.flatMap((u) => u.lessons.map((l) => [l.key, row([1, 1, 3])])));
    expect(routeOf(units, rows, 40, 30)).toMatchObject({ fits: true, needs: 0, over: [] });
    expect(routeOf(units, {}, 0, 30)).toBeNull();
  });
});

describe("today", () => {
  it("fits the time, never the same thing twice, and everything has its turn within two days", () => {
    for (const minutes of [15, 30, 45, 60, 90])
      for (const days of [null, 100, 40, 10]) {
        const kinds = new Set<string>();
        for (const d of [0, 1]) {
          const rows = { "set2/verb-01": row([5, 10, 4]), "set1/art-01": row([1, 5, 3]) };
          const list = todayOf(facts(rows), minutes, days, now + d * DAY);
          expect(list.length).toBeGreaterThan(0);
          expect(new Set(list.map((t) => t.key)).size).toBe(list.length);
          const sum = list.reduce((n, t) => n + t.minutes, 0);
          if (!list.some((t) => t.kind === "model")) expect(sum).toBeLessThanOrEqual(minutes + 10);
          for (const t of list) kinds.add(t.kind);
        }
        expect(kinds.has("mistake")).toBe(true);
        if (days === null) expect([...kinds].sort()).toEqual(["lesson", "mistake", "weak", "words"]);
      }
  });
  it("a new learner begins with the first lesson; near the exam come sets and model tests, no new lessons", () => {
    expect(todayOf(facts({}), 30, null, now)[0]).toMatchObject({ kind: "lesson", key: "m0/l0" });
    const near = [0, 1, 2].flatMap((d) => todayOf(facts({}), 60, 5 - d, now + d * DAY));
    expect(near.some((t) => t.kind === "lesson")).toBe(false);
    expect(near.some((t) => t.kind === "model")).toBe(true);
    expect(near.some((t) => t.kind === "weak")).toBe(true);
  });
  it("what is locked is not on the list", () => {
    const list = todayOf(facts({ "set2/verb-03": row([1, 10, 5]) }, { locked: (k, n) => k.startsWith("m0/") || (n ?? 0) > 2 }), 90, null, now);
    expect(list.every((t) => !t.key.startsWith("m0/") && !/-0[3-9]$/.test(t.key))).toBe(true);
    expect(list.length).toBeGreaterThan(1);
  });
  it("is ticked by what was done today", () => {
    const t = { kind: "weak" as const, key: "a", title: "", href: "", minutes: 5 };
    expect(doneToday(t, { a: row([3, 5, 1]) }, now)).toBe(false);
    expect(doneToday(t, { a: row([3, 5, 0]) }, now)).toBe(true);
    expect(doneToday({ ...t, kind: "lesson" }, { a: row([3, 5, 1]) }, now)).toBe(true);
  });
});
