import { describe, expect, it } from "vitest";

import { DEFAULT_CHANNELS, diffChannels, digestDue, reminderDue, resolvePrefs, wants } from "./prefs";

// 2026-12-11 is a Friday. 03:07 UTC = 09:07 Dhaka.
const fri0907 = new Date("2026-12-11T03:07:00Z");
const fri1507 = new Date("2026-12-11T09:07:00Z");
const thu0907 = new Date("2026-12-10T03:07:00Z");

describe("resolvePrefs / wants", () => {
  it("fills defaults when there is no row", () => {
    const p = resolvePrefs(null);
    expect(p.digest).toBe("weekly");
    expect(p.reminders).toBe("off");
    expect(p.channels).toEqual(DEFAULT_CHANNELS);
    expect(wants(p, "result_ready", "email")).toBe(true);
    expect(wants(p, "comment_reply", "email")).toBe(false);
  });

  it("applies overrides and ignores junk", () => {
    const p = resolvePrefs({ channels: { comment_reply: { email: true }, message: { app: false } }, digest: "nope", reminders: "evening", emailOff: false });
    expect(wants(p, "comment_reply", "email")).toBe(true);
    expect(wants(p, "message", "app")).toBe(false);
    expect(p.digest).toBe("weekly");
    expect(p.reminders).toBe("evening");
  });

  it("emailOff silences every e-mail kind but not the bell", () => {
    const p = resolvePrefs({ channels: {}, digest: "daily", reminders: "off", emailOff: true });
    expect(wants(p, "result_ready", "email")).toBe(false);
    expect(wants(p, "result_ready", "app")).toBe(true);
  });

  it("unknown kinds follow system", () => {
    expect(wants(resolvePrefs(null), "badge", "app")).toBe(true);
    expect(wants(resolvePrefs(null), "badge", "email")).toBe(false);
  });

  it("stores only the differences", () => {
    const p = resolvePrefs(null);
    expect(diffChannels(p.channels)).toEqual({});
    p.channels.system.email = true;
    expect(diffChannels(p.channels)).toEqual({ system: { email: true } });
  });
});

describe("digestDue", () => {
  it("weekly goes on the Friday morning run only", () => {
    expect(digestDue("weekly", fri0907, null)).toBe(true);
    expect(digestDue("weekly", thu0907, null)).toBe(false);
    expect(digestDue("weekly", fri1507, null)).toBe(false);
  });
  it("daily goes every morning, once", () => {
    expect(digestDue("daily", thu0907, null)).toBe(true);
    expect(digestDue("daily", fri0907, thu0907)).toBe(true);
    expect(digestDue("daily", fri0907, new Date(fri0907.getTime() - 60_000))).toBe(false);
  });
  it("off never", () => expect(digestDue("off", fri0907, null)).toBe(false));
});

describe("reminderDue", () => {
  it("fires in the chosen 3-hour window, once a day", () => {
    expect(reminderDue("morning", fri0907, null)).toBe(true);
    expect(reminderDue("afternoon", fri0907, null)).toBe(false);
    expect(reminderDue("afternoon", fri1507, null)).toBe(true);
    expect(reminderDue("evening", new Date("2026-12-11T15:07:00Z"), null)).toBe(true);
    expect(reminderDue("morning", fri0907, thu0907)).toBe(true);
    expect(reminderDue("morning", fri0907, new Date(fri0907.getTime() - 3_600_000))).toBe(false);
    expect(reminderDue("off", fri0907, null)).toBe(false);
  });
});
