import { describe, expect, it } from "vitest";

import { sitesIn, startOf } from "./start-rules";

const base = { text: "ভালোবাসা মানে দুজনের পাগলামি", category: "love", tags: ["love"], checked: true, translated: false, sites: 40 };

describe("a quote's start", () => {
  it("a short, much used caption by the writer leads", () => {
    expect(startOf(base).start).toBe(80);
    expect(startOf({ ...base, category: "proverbs", tags: ["proverb"], sites: 4 }).start).toBeLessThan(50);
    expect(startOf({ ...base, text: "শব্দ ".repeat(60), sites: null, checked: false, category: null, tags: [] }).start).toBeLessThan(30);
  });
  it("keeps its reasons, and they add up", () => {
    const s = startOf(base);
    expect(Object.values(s.reasons).reduce((a, b) => a + b, 0)).toBe(s.start);
  });
  it("reads the number of sites from the staff note", () => {
    expect(sitesIn("x — Used as a quote on 73 sites, for example https://a")).toBe(73);
    expect(sitesIn(null)).toBeNull();
  });
});
