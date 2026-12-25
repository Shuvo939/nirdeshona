import { describe, expect, it } from "vitest";

import { findIct, namesIct } from "./find";

describe("namesIct", () => {
  it.each(["HSC ICT", "hsc ict", "ICT", "ict course", "এইচএসসি আইসিটি", "আইসিটি", "আইসিটি কোর্স", "এইচএসসি", "তথ্য ও যোগাযোগ প্রযুক্তি", "Information and Communication Technology", "HSC-ICT", "আইসিটির প্রশ্ন"])("finds %s", (q) => {
    expect(namesIct(q)).toBe(true);
  });
  it.each(["math", "গণিত", "x", "english grammar", "dictionary", "strict mode"])("ignores %s", (q) => {
    expect(namesIct(q)).toBe(false);
  });
});

describe("findIct", () => {
  it("puts the course first", () => {
    const hits = findIct("এইচএসসি আইসিটি", "bn");
    expect(hits[0]?.path).toBe("/courses/hsc-ict");
  });
  it("finds lessons by title", () => {
    const hits = findIct("সংখ্যা পদ্ধতি", "bn");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.path.startsWith("/ict/"))).toBe(true);
  });
  it("finds nothing for an unrelated word", () => {
    expect(findIct("zzqx", "bn")).toEqual([]);
  });
});
