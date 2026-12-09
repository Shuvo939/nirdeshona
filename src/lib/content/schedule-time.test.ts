import { describe, expect, it } from "vitest";

import { parseScheduleTime } from "./schedule-time";

const now = Date.parse("2026-12-09T10:00:00Z");

describe("parseScheduleTime", () => {
  it("accepts a future time", () => {
    expect(parseScheduleTime("2026-12-10T04:00:00.000Z", now)).toEqual(new Date("2026-12-10T04:00:00.000Z"));
  });
  it("rejects empty, junk and past times", () => {
    expect(parseScheduleTime("", now)).toBe("missing");
    expect(parseScheduleTime("tomorrow", now)).toBe("missing");
    expect(parseScheduleTime(undefined, now)).toBe("missing");
    expect(parseScheduleTime("2026-12-09T09:00:00Z", now)).toBe("past");
    expect(parseScheduleTime("2026-12-09T10:00:30Z", now)).toBe("past");
  });
});
