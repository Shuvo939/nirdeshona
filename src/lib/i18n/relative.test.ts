import { describe, expect, it } from "vitest";

import { feedTime } from "./relative";

const now = Date.parse("2026-12-09T12:00:00+06:00");
const ago = (ms: number) => new Date(now - ms);

describe("feedTime", () => {
  it("counts minutes, hours and days in English", () => {
    expect(feedTime(ago(20_000), "en", now)).toBe("Just now");
    expect(feedTime(ago(60_000), "en", now)).toBe("1m");
    expect(feedTime(ago(5 * 60_000), "en", now)).toBe("5m");
    expect(feedTime(ago(3_600_000), "en", now)).toBe("1h");
    expect(feedTime(ago(10 * 3_600_000), "en", now)).toBe("10h");
    expect(feedTime(ago(86_400_000), "en", now)).toBe("1d");
    expect(feedTime(ago(7 * 86_400_000), "en", now)).toBe("7d");
  });
  it("shows the date after a week, with the year only for another year", () => {
    expect(feedTime("2026-12-01T10:00:00+06:00", "en", now)).toBe("1 December");
    expect(feedTime("2026-01-01T10:00:00+06:00", "en", now)).toBe("1 January");
    expect(feedTime("2025-12-08T10:00:00+06:00", "en", now)).toBe("8 December 2025");
  });
  it("speaks Bangla", () => {
    expect(feedTime(ago(5 * 60_000), "bn", now)).toBe("৫ মি");
    expect(feedTime(ago(3 * 3_600_000), "bn", now)).toBe("৩ ঘ");
    expect(feedTime(ago(2 * 86_400_000), "bn", now)).toBe("২ দিন");
    expect(feedTime("2026-12-01T10:00:00+06:00", "bn", now)).toBe("১ ডিসেম্বর");
  });
});
