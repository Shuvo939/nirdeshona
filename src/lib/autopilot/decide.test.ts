import { describe, expect, it } from "vitest";

import { cleanSettings, decide, DEFAULT_SETTINGS, poolFor, type Signals } from "./decide";

const set = { ...DEFAULT_SETTINGS, mode: "auto" as const };
// 14:00 Dhaka
const AT = "2026-12-07T08:00:00.000Z";
const base = (over: Partial<Signals> = {}): Signals => ({
  at: AT,
  compute: { id: "ep-x", branch: "production", state: "active", minCu: 0.25, maxCu: 1, suspendSeconds: 0 },
  cuHourly: [0.2, 0.2, 0.2],
  rpm: 50,
  doRpm: 0,
  exams: [],
  spentUsd: 3,
  projectedUsd: 10,
  lastChangeAt: null,
  holdUntil: null,
  ...over,
});
const inMin = (m: number) => new Date(new Date(AT).getTime() + m * 60_000).toISOString();

describe("decide", () => {
  it("keeps a normal day as it is", () => {
    const d = decide(base(), set);
    expect(d.change).toBe(false);
    expect([d.minCu, d.maxCu]).toEqual([0.25, 1]);
  });

  it("keeps the range inside Neon's 8 CU limit when going above 8 CU", () => {
    const big = { ...set, ceilingCu: 16, baseMaxCu: 12, examMinCu: 0.5 };
    const d = decide(
      base({ compute: { id: "ep-x", branch: "production", state: "active", minCu: 0.25, maxCu: 8, suspendSeconds: 0 }, exams: [{ id: "e", startsAt: inMin(20), endsAt: null, durationMinutes: 30, expected: 20_000 }] }),
      big,
    );
    expect(d.maxCu).toBe(12);
    expect(d.maxCu - d.minCu).toBeLessThanOrEqual(8);
  });

  it("sizes the database for the expected crowd, within the ceiling", () => {
    const wide = { ...set, ceilingCu: 8 };
    const at = (n: number) => decide(base({ exams: [{ id: "e", startsAt: inMin(20), endsAt: inMin(40), durationMinutes: 30, expected: n }] }), wide);
    expect([at(100).minCu, at(100).maxCu]).toEqual([0.5, 1]);
    expect([at(10_000).minCu, at(10_000).maxCu]).toEqual([1, 4]);
    expect([at(20_000).minCu, at(20_000).maxCu]).toEqual([2, 4]);
    expect([at(50_000).minCu, at(50_000).maxCu]).toEqual([3, 8]);
    // The owner's ceiling still wins.
    const capped = decide(base({ exams: [{ id: "e", startsAt: inMin(20), endsAt: null, durationMinutes: 30, expected: 50_000 }] }), { ...set, ceilingCu: 4 });
    expect(capped.maxCu).toBe(4);
    expect(capped.reasons.join(" ")).toMatch(/ceiling is 4 CU/);
  });

  it("adds up exams that run at the same time", () => {
    const wide = { ...set, ceilingCu: 8 };
    const d = decide(
      base({
        exams: [
          { id: "a", startsAt: inMin(10), endsAt: null, durationMinutes: 30, expected: 9_000 },
          { id: "b", startsAt: inMin(15), endsAt: null, durationMinutes: 30, expected: 9_000 },
        ],
      }),
      wide,
    );
    expect([d.minCu, d.maxCu]).toEqual([2, 4]);
  });

  it("grows for a crowd it sees saving answers, even with nothing scheduled", () => {
    const d = decide(base({ doRpm: 24 * 6_000 }), { ...set, ceilingCu: 8 });
    expect([d.minCu, d.maxCu]).toEqual([1, 4]);
    expect(d.direction).toBe("up");
  });

  it("warms up before a big live exam", () => {
    const d = decide(base({ exams: [{ id: "e", startsAt: inMin(30), endsAt: inMin(60), durationMinutes: 30, expected: 800 }] }), set);
    expect(d.change).toBe(true);
    expect(d.direction).toBe("up");
    expect([d.minCu, d.maxCu]).toEqual([0.5, 2]);
  });

  it("ignores an exam that is hours away", () => {
    expect(decide(base({ exams: [{ id: "e", startsAt: inMin(180), endsAt: null, durationMinutes: 30, expected: 800 }] }), set).change).toBe(false);
  });

  it("scales up on high measured load but never above the ceiling", () => {
    const d = decide(base({ compute: { id: "ep-x", branch: "p", state: "active", minCu: 0.25, maxCu: 2, suspendSeconds: 0 }, cuHourly: [1.8, 1.9, 1.9] }), set);
    expect(d.maxCu).toBe(2);
    expect(d.change).toBe(false);
  });

  it("scales down one step only when it has been quiet", () => {
    const big = { id: "ep-x", branch: "p", state: "active", minCu: 0.5, maxCu: 2, suspendSeconds: 0 };
    const quiet = decide(base({ compute: big, cuHourly: [0.3, 0.2, 0.2] }), set);
    expect(quiet.direction).toBe("down");
    expect(quiet.maxCu).toBe(1);
    const busy = decide(base({ compute: big, cuHourly: [1.2, 1.2, 1.2] }), set);
    expect(busy.maxCu).toBe(2);
  });

  it("waits an hour after a change before going down", () => {
    const d = decide(base({ compute: { id: "ep-x", branch: "p", state: "idle", minCu: 0.25, maxCu: 2, suspendSeconds: 0 }, cuHourly: [0, 0, 0], lastChangeAt: inMin(-20) }), set);
    expect(d.maxCu).toBe(2);
  });

  it("holds at the everyday size when over budget, unless an exam runs", () => {
    const hot = base({ cuHourly: [0.9, 0.9, 0.9], projectedUsd: 40 });
    expect(decide(hot, set).maxCu).toBe(1);
    const exam = decide({ ...hot, exams: [{ id: "e", startsAt: inMin(-10), endsAt: inMin(20), durationMinutes: 30, expected: 50 }] }, set);
    expect(exam.maxCu).toBe(2);
  });

  it("respects a manual hold", () => {
    const d = decide(base({ cuHourly: [0.95, 0.95, 0.95], holdUntil: inMin(30) }), set);
    expect(d.change).toBe(false);
  });

  it("offers the AI only safe alternatives", () => {
    const d = decide(base({ cuHourly: [0.2, 0.9], rpm: 900 }), { ...set, ceilingCu: 4 });
    for (const o of d.options) expect(o.maxCu).toBeLessThanOrEqual(4);
    expect(d.options[0]).toEqual({ minCu: d.minCu, maxCu: d.maxCu });
    expect(d.options).toContainEqual({ minCu: 0.25, maxCu: 1 });
  });

  it("doesn't let the AI shrink a size a live exam needs", () => {
    const d = decide(base({ exams: [{ id: "e", startsAt: inMin(10), endsAt: inMin(40), durationMinutes: 30, expected: 800 }] }), { ...set, ceilingCu: 4 });
    expect(d.options).toEqual([{ minCu: d.minCu, maxCu: d.maxCu }]);
  });
});

describe("cleanSettings", () => {
  it("snaps and orders values", () => {
    const s = cleanSettings({ floorCu: 0.3, ceilingCu: 0.1, baseMaxCu: 9, mode: "x" as never, budgetUsd: -1 });
    expect(s.floorCu).toBe(0.5);
    expect(s.ceilingCu).toBe(0.5);
    expect(s.baseMaxCu).toBe(0.5);
    expect(s.mode).toBe("suggest");
    expect(s.budgetUsd).toBeNull();
  });
});

describe("poolFor", () => {
  it("leaves room in the database and stays inside Hyperdrive's range", () => {
    expect(poolFor(0.25)).toBe(90);
    expect(poolFor(2)).toBe(720);
    expect(poolFor(8)).toBe(1500);
    expect(poolFor(0)).toBe(5);
  });
});
