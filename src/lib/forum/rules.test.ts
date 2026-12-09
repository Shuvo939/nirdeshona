import { describe, expect, it } from "vitest";

import { excerpt, nextVote, normalizeTags, searchWords } from "./rules";

describe("forum rules", () => {
  it("normalises tags", () => {
    expect(normalizeTags("  Physics, #HSC , physics,  ")).toEqual(["physics", "hsc"]);
    expect(normalizeTags("higher math, ভর্তি")).toEqual(["higher-math", "ভর্তি"]);
    expect(normalizeTags("a,b,c,d,e,f,g")).toHaveLength(5);
  });
  it("makes plain excerpts", () => {
    expect(excerpt("**Hello** [world](http://x) `code`")).toBe("Hello world code");
    const long = "শব্দ ".repeat(100);
    expect(excerpt(long, 50).endsWith("…")).toBe(true);
    expect(excerpt(long, 50).length).toBeLessThanOrEqual(51);
  });
  it("picks search words", () => {
    expect(searchWords("নিউটনের গতিসূত্র কী? Newton's law")).toEqual(["নিউটনের", "গতিসূত্র", "newton", "law"]);
  });
  it("toggles votes", () => {
    expect(nextVote(0, 1)).toBe(1);
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(1, -1)).toBe(-1);
  });
});
