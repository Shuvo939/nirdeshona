import { describe, expect, it } from "vitest";

import { CSV_TEMPLATE, parseCsv, rowsToQuestions, type Lookup } from "./csv";

const lookup: Lookup = {
  levels: [{ id: "11111111-1111-4111-8111-111111111111", slug: "ssc", nameBn: "এসএসসি", nameEn: "SSC", subjects: [{ id: "22222222-2222-4222-8222-222222222222", slug: "math", nameBn: "গণিত", nameEn: "Math" }] }],
};
const defaults = { language: "bn" as const, status: "draft" as const };

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","he said ""hi"""\n')).toEqual([
      ["a", "b"],
      ["x, y", 'he said "hi"'],
    ]);
  });
  it("strips BOM and blank lines", () => {
    expect(parseCsv("﻿a\n\n1\n")).toEqual([["a"], ["1"]]);
  });
});

describe("rowsToQuestions", () => {
  it("accepts every row of the template", () => {
    const { results, error } = rowsToQuestions(CSV_TEMPLATE, lookup, defaults);
    expect(error).toBeUndefined();
    expect(results.map((r) => (r.ok ? "ok" : r.error))).toEqual(["ok", "ok", "ok", "ok", "ok"]);
  });
  it("maps Bangla letters, level and subject names", () => {
    const csv = "type,stem,option_a,option_b,correct,level,subject,marks\nএমসিকিউ,প্রশ্ন,এক,দুই,খ,এসএসসি,গণিত,২";
    const [r] = rowsToQuestions(csv, lookup, defaults).results;
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.payload.options?.[1]).toMatchObject({ isCorrect: true });
      expect(r.payload.subjectId).toBe(lookup.levels[0].subjects[0].id);
      expect(r.payload.marks).toBe(2);
    }
  });
  it("reports row errors with line numbers", () => {
    const csv = "type,stem,option_a,option_b,correct\nmcq_single,Q,A,B,\nfoo,Q2,,,";
    const res = rowsToQuestions(csv, lookup, defaults).results;
    expect(res[0]).toMatchObject({ line: 2, ok: false });
    expect(res[1]).toMatchObject({ line: 3, ok: false, error: 'Unknown type "foo"' });
  });
  it("requires a stem column", () => {
    expect(rowsToQuestions("type\nmcq", lookup, defaults).error).toMatch(/stem/);
  });
});
