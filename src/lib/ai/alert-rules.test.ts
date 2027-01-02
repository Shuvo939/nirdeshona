import { describe, expect, it } from "vitest";

import { alertsDue, marksPassed, monthForecast, type AlertFacts, type AlertLimits } from "./alert-rules";
import { laneOf, Rest } from "./lanes";

const L: AlertLimits = { times: 3, dayUsd: 2, first: 10, second: 25, third: 50, step: 100, userPercent: 80, geminiUsd: 0, geminiPercent: 70, failPercent: 10 };
const quiet: AlertFacts = { day: "2026-12-28", todayUsd: 0, usualUsd: 0, jobsUsd: 0, monthUsd: 0, geminiMonthUsd: 0, users: [], failing: [], retired: [], changed: [] };
const keys = (f: Partial<AlertFacts>, l: Partial<AlertLimits> = {}) => alertsDue({ ...quiet, ...f }, { ...L, ...l }).map((a) => a.key);

describe("AI alerts", () => {
  it("a day is unusual only at three times the usual and over $2", () => {
    expect(keys({ todayUsd: 1.9, usualUsd: 0.1 })).toEqual([]);
    expect(keys({ todayUsd: 5, usualUsd: 2 })).toEqual([]);
    expect(keys({ todayUsd: 7, usualUsd: 2 })).toEqual(["day:2026-12-28"]);
    expect(keys({ todayUsd: 1, usualUsd: 0.1, jobsUsd: 40 })).toEqual([]);
  });
  it("marks the month at 10, 25, 50, 100 and every 100 after", () => {
    expect(marksPassed(9, L)).toEqual([]);
    expect(marksPassed(330, L)).toEqual([10, 25, 50, 100, 200, 300]);
    expect(keys({ monthUsd: 60 })).toEqual(["month:2026-12:50"]);
  });
  it("tells of a costly member, Gemini's limit, failures and a retired model", () => {
    expect(keys({ users: [{ id: "a", name: "A", usd: 1, percent: 79 }, { id: "b", name: "B", usd: 2, percent: 90 }] })).toEqual(["user:2026-12:b"]);
    expect(keys({ geminiMonthUsd: 71 })).toEqual([]);
    expect(keys({ geminiMonthUsd: 71 }, { geminiUsd: 100 })).toEqual(["gemini:2026-12"]);
    expect(keys({ failing: [{ feature: "tutor", label: "T", calls: 5, failed: 5 }, { feature: "pdf", label: "P", calls: 20, failed: 3 }, { feature: "scan", label: "S", calls: 20, failed: 2 }] })).toEqual(["fail:2026-12-28:pdf"]);
    expect(keys({ retired: ["m"] })).toEqual(["retired:m"]);
    expect(keys({ changed: [{ model: "gemini/m", reviewed: 20, changed: 9 }] })).toEqual(["marks:2026-12:gemini/m"]);
  });
  it("forecasts the month from the days gone", () => {
    expect(monthForecast(10, new Date("2026-12-10T18:00:00Z"))).toBeCloseTo(31, 0);
    expect(monthForecast(1, new Date("2026-12-01T01:00:00Z"))).toBe(31);
  });
});

it("a limit met by background work never holds back people", () => {
  const r = new Rest();
  r.set("gemini", laneOf("qgen"), 100);
  expect([r.of("gemini", "live"), r.of("gemini", "front"), r.of("gemini", "practice"), r.of("gemini", "back")]).toEqual([0, 0, 0, 100]);
  r.set("gemini", laneOf("tutor"), 50);
  expect([r.of("gemini", "live"), r.of("gemini", "front"), r.of("gemini", "practice"), r.of("gemini", "back")]).toEqual([0, 50, 50, 100]);
  expect(laneOf("grading")).toBe("live");
});
