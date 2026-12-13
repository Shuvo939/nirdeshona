import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Markdown } from "@/components/content/markdown";
import { gradeByRules, type RuleQuestion } from "@/lib/grading/rules";
import { acceptedPerGap, gapCount, gapLabel, inlineText, splitGaps, usesBlanks } from "./blanks";

describe("answer gaps", () => {
  it("counts gaps in the stem, table cells and flow-chart boxes", () => {
    expect(gapCount("He is [[1]] honest man and [[2]] engineer.")).toBe(2);
    expect(gapCount("Fill in the table.", { kind: "table", head: ["Who", "What"], rows: [["Rahim", "[[1]]"], ["[[2]]", "farming"]] })).toBe(2);
    expect(gapCount("Flow chart", { kind: "flow", steps: ["Born in [[1]]", "Went to [[3]]", "[[2]]"] })).toBe(3);
    expect(gapCount("No gaps here")).toBe(0);
  });

  it("splits text into pieces and gap numbers", () => {
    expect(splitGaps("A [[1]] b [[2]]")).toEqual(["A ", 1, " b ", 2]);
    expect(gapLabel(1, false)).toBe("a");
    expect(gapLabel(2, true)).toBe("খ");
    expect(acceptedPerGap(["an||a", "the"])).toEqual([["an", "a"], ["the"]]);
  });

  it("knows which questions are answered gap by gap or inline", () => {
    expect(usesBlanks({ type: "fill_blank", stem: "x [[1]]" })).toBe(true);
    expect(usesBlanks({ type: "fill_blank", stem: "x ___" })).toBe(false);
    expect(inlineText({ type: "grammar", stem: "If I were a bird, [[1]]" })).toBe(true);
    expect(inlineText({ type: "grammar", stem: "[[1]] and [[2]]" })).toBe(false);
  });

  it("grades each gap with partial credit", () => {
    const q: RuleQuestion = {
      type: "fill_blank",
      marks: 2,
      negativeMarks: 0,
      options: [],
      key: { accepted: ["an||a", "the"], patterns: [], numericValue: null, tolerance: 0, caseSensitive: false, ignorePunctuation: true, partialCredit: true },
    };
    expect(gradeByRules(q, { blanks: ["A", "the"] })).toMatchObject({ correct: true, score: 2 });
    expect(gradeByRules(q, { blanks: ["an", "a"] })).toMatchObject({ correct: false, score: 1 });
  });

  it("draws gaps in Markdown but leaves code and maths alone", () => {
    const out = renderToStaticMarkup(createElement(Markdown, { math: true } as ComponentProps<typeof Markdown>, "He is [[1]] man. `[[2]]` and $x^2$"));
    expect(out).toContain("(a)");
    expect(out).toContain("<code>[[2]]</code>");
    expect(out).not.toContain("$x^2$");
    // [[box]] marks where the word box goes; without a question around it, nothing is drawn.
    const box = renderToStaticMarkup(createElement(Markdown, null, "Fill in.\n\n[[box]]\n\nText [[1]]."));
    expect(box).not.toContain("[[box]]");
  });
});
