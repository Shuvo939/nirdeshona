import { describe, expect, it } from "vitest";

import { examKinds, kindChips, parseKinds } from "./kinds";

const of = (title: string, slug: string, types: string[], pattern = false) => examKinds({ title, slug, types, pattern });

describe("what sort of paper an exam is", () => {
  it("reads the form from the questions and the occasion from the name", () => {
    expect(of("এইচএসসি আইসিটি — ঢাকা বোর্ড ২০১৯ (সৃজনশীল)", "hsc-ict-cq-dhaka-2019", ["creative"])).toEqual(["creative", "board"]);
    expect(of("এইচএসসি আইসিটি — আলিম পরীক্ষা ২০১৮ (MCQ)", "hsc-ict-board-alim-2018", ["mcq_single"])).toEqual(["mcq", "board"]);
    expect(of("এইচএসসি আইসিটি — অধ্যায় ১: বোর্ড পরীক্ষার MCQ", "hsc-ict-board-chapter-1", ["mcq_single"])).toEqual(["mcq", "board", "chapter"]);
    expect(of("এইচএসসি আইসিটি — মডেল টেস্ট ১ (MCQ, সব অধ্যায়)", "hsc-ict-model-test-mcq-01", ["mcq_single"])).toEqual(["mcq", "model"]);
    expect(of("HSC English 1st Paper — Reading Test 1", "hsc-english-1st-reading-01", ["comprehension", "fill_blank", "matching"])).toEqual(["reading"]);
    expect(of("HSC English 2nd Paper — Grammar Test 1", "hsc-english-2nd-grammar-01", ["comprehension", "fill_blank", "written"])).toEqual(["grammar"]);
    expect(of("সংক্ষিপ্ত প্রশ্ন", "ssc-bgs-short", ["short_answer"])).toEqual(["written"]);
    expect(of("বিসিএস প্রিলিমিনারি", "bcs-1", ["mcq_single"], true)).toEqual(["mcq", "model"]);
  });

  it("knows a chapter in either spelling of য়", () => {
    expect(of("অধ্যায় ২", "x", ["creative"])).toEqual(["creative", "chapter"]);
    expect(of("অধ্যায় ২", "x", ["creative"])).toEqual(["creative", "chapter"]);
  });
});

describe("the filter chips", () => {
  const all = [["mcq", "board"], ["creative", "board"], ["mcq", "chapter"], ["mcq", "model"]] as Parameters<typeof kindChips>[0];

  it("counts next to the other group's choice, and a second tap takes a choice off", () => {
    const { forms, occasions } = kindChips(all, parseKinds("board"));
    expect(forms.map((c) => [c.kind, c.n, c.param])).toEqual([["mcq", 1, "mcq,board"], ["creative", 1, "creative,board"]]);
    expect(occasions.map((c) => [c.kind, c.n, c.on, c.param])).toEqual([["board", 2, true, undefined], ["model", 1, false, "model"], ["chapter", 1, false, "chapter"]]);
  });

  it("leaves out a sort that every exam shares, unless it is chosen", () => {
    expect(kindChips([["mcq"], ["mcq"]], {}).forms).toEqual([]);
    expect(kindChips([["mcq"], ["mcq"]], { form: "mcq" }).forms).toHaveLength(1);
  });

  it("ignores words it does not know", () => {
    expect(parseKinds("x,creative,<b>")).toEqual({ form: "creative", occasion: undefined });
  });
});
