import { describe, expect, it } from "vitest";

import { circularIcs, circularSlug, dhakaToday, inView, phaseOf } from "./rules";

const c = (applyFrom: string | null, applyUntil: string | null, examDate: string | null = null) => ({ applyFrom, applyUntil, examDate });
const today = "2026-12-12";

describe("circular rules", () => {
  it("knows the phase on a Dhaka day", () => {
    expect(phaseOf(c("2026-12-20", "2027-01-10"), today)).toBe("upcoming");
    expect(phaseOf(c("2026-12-01", "2027-01-10"), today)).toBe("open");
    expect(phaseOf(c(null, "2026-12-15"), today)).toBe("closing");
    expect(phaseOf(c(null, "2026-12-12"), today)).toBe("closing");
    expect(phaseOf(c(null, "2026-12-11"), today)).toBe("closed");
    expect(phaseOf(c(null, null), today)).toBe("open");
  });

  it("puts circulars in the right lists", () => {
    const closedWithExam = c("2026-11-01", "2026-11-30", "2027-01-20");
    expect(inView(closedWithExam, "closed", today)).toBe(true);
    expect(inView(closedWithExam, "exams", today)).toBe(true);
    expect(inView(closedWithExam, "open", today)).toBe(false);
    expect(inView(c(null, "2026-12-13"), "open", today)).toBe(true);
    expect(inView(c("2026-12-30", null), "upcoming", today)).toBe(true);
    expect(inView(c(null, null, "2026-12-01"), "exams", today)).toBe(false);
  });

  it("uses the Dhaka date, not UTC", () => {
    expect(dhakaToday(new Date("2026-12-11T19:30:00Z"))).toBe("2026-12-12");
    expect(dhakaToday(new Date("2026-12-11T17:30:00Z"))).toBe("2026-12-11");
  });

  it("makes short ASCII slugs", () => {
    expect(circularSlug("47th BCS Preliminary — Circular!", "2026-12-20")).toBe("47th-bcs-preliminary-circular-2026-12");
    expect(circularSlug("বিজ্ঞপ্তি", "2026-12-20")).toBe("circular-2026-12");
  });

  it("writes an all-day calendar with the deadline and the exam", () => {
    const ics = circularIcs({ id: "x", title: "47th BCS, preliminary", url: "https://nirdeshona.com/bn/circulars/a", applyFrom: null, applyUntil: "2026-12-31", examDate: "2027-02-05" }, new Date("2026-12-12T00:00:00Z"));
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270205");
    expect(ics).toContain("SUMMARY:Last day to apply: 47th BCS\\, preliminary");
    expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    // Folded by bytes (a Bangla letter is three), and unfolding gives the title back.
    const title = "বাংলাদেশ সরকারি কর্ম কমিশনের ৪৭তম বিসিএস প্রিলিমিনারি পরীক্ষা ও আবেদনের বিজ্ঞপ্তি";
    const bn = circularIcs({ id: "y", title, url: "https://nirdeshona.com/bn/circulars/b", applyFrom: null, applyUntil: "2026-12-31", examDate: null });
    expect(bn.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(bn.replace(/\r\n /g, "")).toContain(`SUMMARY:Last day to apply: ${title}`);
  });
});
