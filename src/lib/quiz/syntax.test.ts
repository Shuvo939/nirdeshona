import { describe, expect, it } from "vitest";

import { drawSome, QUIZ_LINE, quizEmbedLine, quizIframe, quizRefs } from "./syntax";

describe("quiz embed syntax", () => {
  it("finds quiz lines, Bangla slugs included, once each", () => {
    const md = ["# শিরোনাম", "::quiz[bcs-practice-1]", "  ::quiz[বাংলা-ব্যাকরণ]  ", "text ::quiz[inline] no", "::quiz[bcs-practice-1]", "::exercise[x]"].join("\n");
    expect(quizRefs(md)).toEqual(["bcs-practice-1", "বাংলা-ব্যাকরণ"]);
  });

  it("rejects odd slugs", () => {
    expect(QUIZ_LINE.test("::quiz[a b]")).toBe(false);
    expect(QUIZ_LINE.test("::quiz[]")).toBe(false);
    expect(QUIZ_LINE.test("::quiz[<script>]")).toBe(false);
    expect(QUIZ_LINE.test(quizEmbedLine("gk-2026"))).toBe(true);
  });

  it("builds a safe iframe snippet", () => {
    const code = quizIframe("https://nirdeshona.com", "bn", "বাংলা-কুইজ", 'Quiz "1" <b>');
    expect(code).toContain('src="https://nirdeshona.com/bn/embed/quiz/%E0%A6%AC');
    expect(code).toContain('title="Quiz 1 b"');
    expect(code).not.toContain("<b>");
  });

  it("draws n distinct items, or all of them", () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    const five = drawSome(items, 5);
    expect(five).toHaveLength(5);
    expect(new Set(five).size).toBe(5);
    expect(drawSome(items, null).sort((a, b) => a - b)).toEqual(items);
    expect(drawSome(items, 50)).toHaveLength(20);
    expect(items[0]).toBe(0); // the input is not changed
  });
});
