import { describe, expect, it } from "vitest";

import { addDays, buildRoutine, daysLeft, dhakaNow, hm, nextStart, parseHm, sortSessions, toIcs, weekOf } from "./planner-rules";

describe("study planner rules", () => {
  it("reads the day, weekday and minute in Dhaka time", () => {
    // 2026-12-11 19:30 UTC = 2026-12-12 01:30 in Dhaka (a Saturday)
    expect(dhakaNow(new Date("2026-12-11T19:30:00Z"))).toEqual({ day: "2026-12-12", weekday: 6, minute: 90 });
  });

  it("builds the Saturday-first week around a day", () => {
    const w = weekOf("2026-12-11"); // Friday
    expect(w[0]).toEqual({ day: "2026-12-05", weekday: 6 });
    expect(w[6]).toEqual({ day: "2026-12-11", weekday: 5 });
    expect(weekOf("2026-12-12")[0].day).toBe("2026-12-12");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("counts days left", () => {
    expect(daysLeft("2027-02-01", "2026-12-11")).toBe(52);
    expect(daysLeft("2026-12-10", "2026-12-11")).toBe(-1);
  });

  it("formats and parses times", () => {
    expect(hm(450)).toBe("07:30");
    expect(parseHm("7:05")).toBe(425);
    expect(parseHm("24:00")).toBeNull();
    expect(parseHm("ab")).toBeNull();
  });

  it("sorts sessions Saturday first", () => {
    const s = sortSessions([
      { weekday: 0, startMin: 60 },
      { weekday: 6, startMin: 600 },
      { weekday: 6, startMin: 300 },
      { weekday: 5, startMin: 0 },
    ]);
    expect(s.map((x) => `${x.weekday}-${x.startMin}`)).toEqual(["6-300", "6-600", "0-60", "5-0"]);
  });

  it("builds a fair routine and stops at midnight", () => {
    const r = buildRoutine({ subjects: ["Bangla", " ", "Maths", "Physics"], weekdays: [0, 6], startMin: 23 * 60 - 60, minutes: 45, perDay: 3, breakMin: 15 });
    // 22:00 and 23:00 fit (23:00 + 45 = 23:45), 24:00 doesn't
    expect(r).toEqual([
      { weekday: 6, startMin: 1320, minutes: 45, subject: "Bangla" },
      { weekday: 6, startMin: 1380, minutes: 45, subject: "Maths" },
      { weekday: 0, startMin: 1320, minutes: 45, subject: "Physics" },
      { weekday: 0, startMin: 1380, minutes: 45, subject: "Bangla" },
    ]);
    expect(buildRoutine({ subjects: [], weekdays: [1], startMin: 0, minutes: 30, perDay: 2, breakMin: 0 })).toEqual([]);
  });

  it("finds the next start of a weekly session", () => {
    const now = new Date("2026-12-11T03:00:00Z"); // Friday 09:00 Dhaka
    expect(nextStart(5, 10 * 60, now).toISOString()).toBe("2026-12-11T04:00:00.000Z"); // later today
    expect(nextStart(5, 8 * 60, now).toISOString()).toBe("2026-12-18T02:00:00.000Z"); // already started → next week
    expect(nextStart(6, 0, now).toISOString()).toBe("2026-12-11T18:00:00.000Z"); // Saturday 00:00 Dhaka
  });

  it("writes a valid calendar file with folded lines", () => {
    const ics = toIcs({
      name: "My plan",
      now: new Date("2026-12-11T03:00:00Z"),
      sessions: [{ id: "a", weekday: 6, startMin: 420, minutes: 60, subject: "বাংলা; ব্যাকরণ, সমাস", note: "অধ্যায় ১–৩ ".repeat(10) }],
      exams: [{ id: "e", title: "Model test", startsAt: new Date("2026-12-20T04:00:00Z"), endsAt: new Date("2026-12-20T05:00:00Z"), url: "https://nirdeshona.com/bn/exams/model" }],
    });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261212T010000Z");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=SA");
    expect(ics).toContain("SUMMARY:বাংলা\\; ব্যাকরণ\\, সমাস");
    expect(ics).toContain("DTSTART:20261220T040000Z");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`DESCRIPTION:${"অধ্যায় ১–৩ ".repeat(10)}`);
  });
});
