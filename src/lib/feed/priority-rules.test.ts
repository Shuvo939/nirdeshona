import { describe, expect, it } from "vitest";

import { moved, priorityFactor, tally, unused, voice, whyMoved, withNewTastes, type Use } from "./priority-rules";
import { seasonOf, timeFit } from "./season";

const shown = (n = 1, days = 1): Use => ({ kind: "shown", n, days });
const did = (kind: Use["kind"], days = 1, n = 1): Use => ({ kind, n, days });
const people = (n: number, uses: Use[]) => Array.from({ length: n }, () => uses);

describe("priority", () => {
  it("what people share goes up, what they pass over goes down", () => {
    const loved = tally([...people(20, [shown(), did("share")]), ...people(80, [shown()])]);
    const passed = tally(people(100, [shown(4)]));
    const usual = 0.4;
    expect(moved(50, loved, usual)).toBeGreaterThan(60);
    expect(moved(50, passed, usual)).toBeLessThan(20);
    expect(moved(50, { people: 100, worth: 40 }, usual)).toBe(50);
  });

  it("goes by the share of people it was shown to, not by the count", () => {
    const small = tally([...people(10, [shown(), did("save")]), ...people(20, [shown()])]);
    const big = tally([...people(12, [shown(), did("save")]), ...people(600, [shown()])]);
    expect(moved(50, small, 0.4)).toBeGreaterThan(moved(50, big, 0.4));
  });

  it("little proof moves little: one share, or five who did nothing", () => {
    expect(moved(50, tally([[shown(), did("share")]]), 0.4) - 50).toBeLessThan(14);
    expect(50 - moved(50, tally(people(5, [shown()])), 0.4)).toBeLessThan(6);
  });

  it("one person is one voice, however often they tap and whatever they do", () => {
    const once = tally([[shown(), did("share")]]);
    expect(tally([[shown(20), did("share", 1, 50), did("copy", 1, 9), did("save"), did("like")]]).worth).toBe(once.worth);
    expect(voice([shown(), did("share"), did("less")]).worth).toBeLessThan(0);
  });

  it("old use fades", () => {
    const [now, then] = [tally(people(10, [shown(), did("share")])), tally(people(10, [shown(1, 90), did("share", 90)]))];
    expect(then.worth).toBeLessThan(now.worth / 3);
    expect(then.people).toBeLessThan(now.people / 3);
  });

  it("a new one gets its chance, pins stand above the rules", () => {
    const f = (score: number, people = 100, pin: "top" | "bottom" | null = null) => priorityFactor({ score, people, pin });
    expect(f(50, 0)).toBeGreaterThan(f(50, 100));
    expect(f(90)).toBeGreaterThan(f(50));
    expect(f(10, 100, "top")).toBeGreaterThan(f(100));
    expect(f(100, 0, "bottom")).toBeLessThan(f(5));
  });

  it("names what nobody uses, and says why", () => {
    const w = { start: 55, score: 12, people: 120, used: { passed: 60, like: 1 } };
    expect(unused(w)).toBe(true);
    expect(unused({ ...w, people: 10 })).toBe(false);
    expect(unused({ ...w, pin: "top" })).toBe(false);
    expect(whyMoved(w)).toBe("Shown to about 120 people: 60 passed over it again and again, 1 liked it");
  });

  it("two in ten are of a new taste", () => {
    const list = Array.from({ length: 40 }, (_, i) => (i < 30 ? `known${i}` : `new${i}`));
    const out = withNewTastes(list, (x) => x.startsWith("new"));
    expect(out).toHaveLength(40);
    for (const from of [0, 10, 20]) expect(out.slice(from, from + 10).filter((x) => x.startsWith("new"))).toHaveLength(2);
    expect(out.slice(0, 4)).toEqual(list.slice(0, 4));
  });
});

describe("what the day asks for", () => {
  const at = (s: string) => seasonOf(Date.parse(`${s}+06:00`));
  it("lifts the day's subjects in Bangladesh time", () => {
    expect(at("2027-02-21T12:00:00").language).toBeGreaterThan(2);
    expect(at("2026-12-16T00:30:00").homeland).toBeGreaterThan(2);
    expect(at("2027-05-09T12:00:00").parents).toBe(3); // second Sunday of May
    expect(at("2027-05-16T12:00:00").parents).toBeUndefined();
    expect(timeFit(["books"], at("2027-01-15T12:00:00"))).toBe(1);
  });
  it("mornings are for hope, nights for longing", () => {
    expect(at("2027-01-15T07:00:00").hope).toBeGreaterThan(1);
    expect(at("2027-01-15T23:00:00").sorrow).toBeGreaterThan(1);
  });
});
