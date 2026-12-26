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
  it("looks inside lessons, in any word order and with Bangla endings", () => {
    const first = (q: string) => findIct(q, "bn", 5).map((h) => h.path);
    expect(first("xnor").length).toBeGreaterThan(0);
    expect(first("ডি মরগান উপপাদ্য").some((p) => p.startsWith("/ict/number-system"))).toBe(true);
    expect(first("ফিশিং").length).toBeGreaterThan(0);
    expect(first("টপোলজি স্টার")).toContain("/ict/communication-networking/topology");
    expect(first("ict topology")).toContain("/ict/communication-networking/topology");
    expect(first("লজিক গেটের").length).toBeGreaterThan(0);
  });
  it("finds labs and challenges", () => {
    expect(findIct("সার্কিট বিল্ডার", "bn").map((h) => h.path)).toContain("/ict/lab/circuit");
    expect(findIct("জোড় না বিজোড়", "bn", 20).map((h) => h.path)).toContain("/ict/challenges/c-even-odd");
  });
  it("puts a title match before a mention in the text", () => {
    expect(findIct("ব্লুটুথ", "bn")[0]?.path).toBe("/ict/communication-networking/bluetooth");
  });
  it("finds nothing for an unrelated word", () => {
    expect(findIct("zzqx", "bn")).toEqual([]);
  });
});
