import { describe, expect, it } from "vitest";

import { keywordsOf, stem } from "./keywords";

describe("the words a post is about", () => {
  it("joins a word's endings", () => {
    expect(stem("স্কলারশিপের")).toBe(stem("স্কলারশিপে"));
    expect(stem("স্কলারশিপগুলো")).toBe(stem("স্কলারশিপ"));
    expect(stem("Scholarships")).toBe("scholarship");
  });
  it("leaves short words whole", () => {
    expect(stem("ঘরে")).toBe("ঘরে");
    expect(stem("class")).toBe("class");
  });
  it("puts the title first and drops filler and numbers", () => {
    const k = keywordsOf("বিদেশে স্কলারশিপ পাওয়ার উপায়", "স্কলারশিপের জন্য ielts লাগে এবং ২০২৬ সালে আবেদন করতে হবে। ielts ছাড়াও হয়।");
    expect(k[0]).toBe("স্কলারশিপ");
    expect(k).toContain("ielts");
    expect(k).not.toContain("জন্য");
    expect(k).not.toContain("২০২৬");
    expect(k.length).toBeLessThanOrEqual(8);
  });
  it("finds nothing in nothing", () => expect(keywordsOf("", "")).toEqual([]));
});
