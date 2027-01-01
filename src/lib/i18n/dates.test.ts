import { describe, expect, it } from "vitest";

import { clockText, dateText, formatDate } from "./config";

describe("dates are spelled the same on the server and in every browser", () => {
  it("in Dhaka's time", () => {
    expect(formatDate("2026-12-31T18:30:00Z", "bn")).toBe("১ জানুয়ারি, ২০২৭");
    expect(formatDate("2026-12-31T17:30:00Z", "en")).toBe("31 December 2026");
    expect(formatDate("2027-01-01T17:53:00Z", "bn", true)).toBe("১ জানুয়ারি, ২০২৭, রাত ১১:৫৩");
    expect(formatDate("2027-01-01T17:53:00Z", "en", true)).toBe("1 January 2027, 23:53");
    expect(clockText("2027-01-01T18:05:00Z", "bn")).toBe("রাত ১২:০৫");
    expect(clockText("2027-01-01T06:00:00Z", "bn")).toBe("দুপুর ১২:০০");
  });
  it("with only the parts asked for, and a bare calendar day as it is", () => {
    expect(dateText("2027-01-02T00:00:00Z", "bn", { weekday: true, year: false, zone: "utc" })).toBe("শনিবার, ২ জানুয়ারি");
    expect(dateText("2027-01-02T00:00:00Z", "en", { weekday: true, year: false, zone: "utc" })).toBe("Saturday 2 January");
    expect(dateText("2027-02-01T00:00:00Z", "bn", { day: false, zone: "utc" })).toBe("ফেব্রুয়ারি ২০২৭");
    expect(dateText("2027-02-01T00:00:00Z", "en", { day: false, month: "short", zone: "utc" })).toBe("Feb 2027");
    expect(() => dateText("no day", "bn")).toThrow();
  });
});
