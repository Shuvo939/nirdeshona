import { describe, expect, it } from "vitest";

import { bannerShows, noticeSlug, safeLink, specialDayOn, validMonthDay } from "./rules";

const day = (id: string, month: number, d: number, year: number | null = null, hidden = false) => ({ id, month, day: d, year, hidden });

describe("special days", () => {
  it("finds the day for a Dhaka date, preferring a one-year entry", () => {
    const days = [day("victory", 12, 16), day("eid", 3, 20, 2026), day("old-eid", 3, 20, 2025), day("every", 3, 20)];
    expect(specialDayOn(days, "2026-12-16")?.id).toBe("victory");
    expect(specialDayOn(days, "2026-03-20")?.id).toBe("eid");
    expect(specialDayOn(days, "2027-03-20")?.id).toBe("every");
    expect(specialDayOn(days, "2026-12-15")).toBeNull();
  });

  it("skips hidden days", () => {
    expect(specialDayOn([day("v", 12, 16, null, true)], "2026-12-16")).toBeNull();
  });

  it("checks month and day", () => {
    expect(validMonthDay(2, 29)).toBe(true);
    expect(validMonthDay(2, 30)).toBe(false);
    expect(validMonthDay(13, 1)).toBe(false);
    expect(validMonthDay(4, 31)).toBe(false);
  });
});

describe("notices", () => {
  it("shows a banner while published and not past its last day", () => {
    const n = { status: "published", banner: true, bannerUntil: "2026-12-20" };
    expect(bannerShows(n, "2026-12-20")).toBe(true);
    expect(bannerShows(n, "2026-12-21")).toBe(false);
    expect(bannerShows({ ...n, bannerUntil: null }, "2030-01-01")).toBe(true);
    expect(bannerShows({ ...n, status: "draft" }, "2026-12-01")).toBe(false);
    expect(bannerShows({ ...n, banner: false }, "2026-12-01")).toBe(false);
  });

  it("makes ASCII slugs with the month", () => {
    expect(noticeSlug("Exam schedule: HSC 2026!", "2026-12-13")).toBe("exam-schedule-hsc-2026-2026-12");
    expect(noticeSlug("পরীক্ষার সময়সূচি", "2026-12-13")).toBe("notice-2026-12");
  });

  it("accepts only site paths and web links", () => {
    expect(safeLink("/exams")).toBe(true);
    expect(safeLink("https://bpsc.gov.bd/x")).toBe(true);
    expect(safeLink("//evil.example")).toBe(false);
    expect(safeLink("javascript:alert(1)")).toBe(false);
  });
});
