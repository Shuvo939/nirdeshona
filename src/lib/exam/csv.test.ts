import { describe, expect, it } from "vitest";

import { boardLabel } from "./boards";
import { CSV_TEMPLATE, parseCsv, rowsToQuestions, type Lookup } from "./csv";

const lookup: Lookup = {
  levels: [{ id: "11111111-1111-4111-8111-111111111111", slug: "ssc", nameBn: "এসএসসি", nameEn: "SSC", subjects: [{ id: "22222222-2222-4222-8222-222222222222", slug: "math", nameBn: "গণিত", nameEn: "Math", chapters: [{ id: "33333333-3333-4333-8333-333333333333", nameBn: "অধ্যায় ১: সেট", nameEn: "Sets" }, { id: "44444444-4444-4444-8444-444444444444", nameBn: "অধ্যায় ১০: পরিসংখ্যান", nameEn: null }] }] }],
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
  it("keeps AI-marked rows as drafts: the file carries no marking criteria", () => {
    const { results } = rowsToQuestions(CSV_TEMPLATE, lookup, { ...defaults, status: "active" });
    expect(results.map((r) => r.ok && r.payload.status)).toEqual(["active", "active", "active", "active", "draft"]);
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
  it("files past-paper rows under a chapter with an unverified source", () => {
    const row = (chapter: string, board: string, year: string) => `stem,option_a,option_b,correct,level,subject,chapter,board,year,exam\nপ্রশ্ন,এক,দুই,ক,ssc,math,${chapter},${board},${year},এসএসসি`;
    const run = (csv: string, extra = {}) => rowsToQuestions(csv, lookup, { ...defaults, ...extra }).results[0];
    const r = run(row("১", "ঢাকা বোর্ড", "২০২৩"));
    expect(r.ok && r.payload).toMatchObject({ chapterId: "33333333-3333-4333-8333-333333333333", board: "dhaka", examYear: 2023, sources: [{ kind: "past_paper", authority: "dhaka", year: 2023, exam: "এসএসসি", verified: false }] });
    const checked = run(row("পরিসংখ্যান", "Comilla", "2022"), { verified: true });
    expect(checked.ok && checked.payload).toMatchObject({ chapterId: "44444444-4444-4444-8444-444444444444", sources: [{ authority: "cumilla", verified: true }] });
    expect(run(row("৭", "", ""))).toMatchObject({ ok: false, error: expect.stringContaining("Unknown chapter") });
    expect(run(row("", "ঢাকা", ""))).toMatchObject({ ok: false, error: expect.stringContaining("both board and year") });
    const plain = run(row("", "", ""));
    expect(plain.ok && plain.payload.sources).toEqual([]);
  });
});

describe("boards", () => {
  it("reads any spelling and shows the reader's language", () => {
    expect(boardLabel("ময়মনসিংহ", "en")).toBe("Mymensingh Board");
    expect(boardLabel("dhaka", "bn")).toBe("ঢাকা বোর্ড");
    expect(boardLabel("bpsc", "bn")).toBe("bpsc");
    expect(boardLabel(null, "bn")).toBeNull();
  });
});
