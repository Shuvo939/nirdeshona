import { describe, expect, it } from "vitest";

import { after, begin, face, faceLeft, goOn, hold, laps, perDay, planOf, PLANS, spent, type Phase } from "./clock";

describe("clocks", () => {
  it("doesn't count the time it stood still, however often", () => {
    let r = { from: 1000, held: null as number | null, still: 0 };
    r = hold(r, 11_000);
    expect(spent(r, 99_000)).toBe(10_000);
    r = goOn(r, 61_000);
    expect(spent(r, 66_000)).toBe(15_000);
    r = goOn(hold(r, 66_000), 70_000);
    expect(spent(r, 71_000)).toBe(16_000);
    expect(hold(hold(r, 80_000), 90_000).held).toBe(80_000);
  });
  it("goes through a whole set", () => {
    let f: { phase: Phase; round: number } = { phase: "study", round: 0 };
    const seen: string[] = [];
    for (let i = 0; i < 9; i++) {
      seen.push(f.phase);
      f = after(f, PLANS.classic);
    }
    expect(seen).toEqual(["study", "short", "study", "short", "study", "short", "study", "long", "study"]);
    expect(f.round).toBe(1);
    expect(after({ phase: "study", round: 0 }, { ...PLANS.classic, rounds: 1 }).phase).toBe("long");
  });
  it("knows its plans", () => {
    expect(planOf({ study: 50, short: 10, long: 20, rounds: 3 })).toBe("deep");
    expect(planOf({ ...PLANS.deep, short: 9 })).toBeNull();
    expect(begin(PLANS.deep, "long", 3, "", 5)).toMatchObject({ ms: 1_200_000, from: 5, held: null });
  });
  it("writes the time", () => {
    expect([face(0), face(65_300, true), face(3_909_000), faceLeft(1), faceLeft(1_500_000)]).toEqual(["00:00", "01:05.3", "1:05:09", "00:01", "25:00"]);
  });
  it("splits laps and marks the ends", () => {
    expect(laps([60, 30, 20]).map((l) => [l.split, l.mark])).toEqual([[30, "slow"], [10, "fast"], [20, ""]]);
    expect(laps([20, 10]).every((l) => !l.mark)).toBe(true);
    expect(laps([30, 20, 10]).every((l) => !l.mark)).toBe(true);
  });
  it("adds up days", () => {
    const d = (day: string, seconds: number) => ({ at: 0, day, seconds, label: "", whole: true });
    expect(perDay([d("a", 5), d("b", 7), d("a", 1)], ["a", "b", "c"])).toEqual([6, 7, 0]);
  });
});
