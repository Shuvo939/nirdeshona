import { describe, expect, it } from "vitest";

import { dailyIndex, dhakaDay, nextBox, nextDue, streak } from "./srs";

const DAY = 86_400_000;

describe("spaced repetition", () => {
  it("moves boxes", () => {
    expect(nextBox(1, true)).toBe(2);
    expect(nextBox(6, true)).toBe(6);
    expect(nextBox(4, false)).toBe(1);
  });
  it("schedules reviews", () => {
    const now = Date.UTC(2026, 11, 9, 6);
    expect(nextDue(2, true, now).getTime()).toBe(now + 2 * DAY);
    expect(nextDue(1, false, now).getTime()).toBe(now + 10 * 60_000);
  });
  it("uses Dhaka days", () => {
    expect(dhakaDay(Date.UTC(2026, 11, 9, 19))).toBe("2026-12-10");
    expect(dhakaDay(Date.UTC(2026, 11, 9, 17))).toBe("2026-12-09");
  });
  it("counts streaks", () => {
    const now = Date.UTC(2026, 11, 9, 6);
    expect(streak(["2026-12-09", "2026-12-08", "2026-12-07"], now)).toBe(3);
    expect(streak(["2026-12-08", "2026-12-07"], now)).toBe(2);
    expect(streak(["2026-12-07"], now)).toBe(0);
    expect(streak([], now)).toBe(0);
  });
  it("picks the same daily index all day", () => {
    const a = dailyIndex(50, Date.UTC(2026, 11, 9, 1));
    expect(dailyIndex(50, Date.UTC(2026, 11, 9, 15))).toBe(a);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(dailyIndex(0)).toBe(-1);
  });
});
