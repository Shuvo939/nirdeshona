import { describe, expect, it } from "vitest";

import { layText, mathInside, plainSigns, type Piece } from "./layout";

const p = (str: string, x: number, y: number, w: number, h = 10, eol = false): Piece => ({ str, x, y, w, h, eol });

describe("formulas in a PDF's text", () => {
  it("raised and lowered signs go to their letter, in whatever order they are drawn", () => {
    expect(layText([p("H", 0, 100, 7), p("2", 7, 97, 4, 7), p("O", 11, 100, 8)]).text).toBe("H₂O");
    expect(layText([p("E = mc", 0, 100, 34), p("2", 34, 104, 4, 7)]).text).toBe("E = mc²");
    expect(layText([p("a", 0, 100, 5), p("+b", 12, 100, 14), p("2", 5, 104, 4, 7), p("2", 26, 104, 4, 7)]).text.replace(/ /g, "")).toBe("a²+b²");
    expect(layText([p("x", 0, 100, 5), p("n+1", 5, 104, 11, 7)]).text).toBe("xⁿ⁺¹");
  });
  it("a fraction is written on its line", () => {
    const got = layText([p("v =", 0, 100, 16), p("s", 23, 107, 5), p("t", 23, 93, 4), p("+ u", 34, 100, 14)]);
    expect(got.text.trim()).toBe("v = s/t + u");
    expect(got.hard).toBe(true);
  });
  it("ordinary lines stay lines", () => {
    const got = layText([p("প্রথম লাইনের লেখা", 0, 100, 120, 10, true), p("দ্বিতীয় লাইনের লেখা", 0, 86, 130, 10, true), p("Third line", 0, 72, 50)]);
    expect(got.text.trim().split("\n")).toHaveLength(3);
    expect(got.hard).toBe(false);
  });
  it("mathematical letters and old symbol fonts become ordinary signs", () => {
    expect(plainSigns("𝑥 = 𝛼")).toBe("x = α");
    expect(plainSigns("ﬁnd")).toBe("find");
    expect(plainSigns("\uF061\uF0A3")).toBe("α≤");
  });
  it("tells a page with formulas from a page of prose", () => {
    expect(mathInside("F = ma")).toBe(true);
    expect(mathInside("√2 একটি অমূলদ সংখ্যা")).toBe(true);
    expect(mathInside("ঢাকা বাংলাদেশের রাজধানী। Dhaka is the capital (1971).")).toBe(false);
  });
});
