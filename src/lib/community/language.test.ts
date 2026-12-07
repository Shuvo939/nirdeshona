import { describe, expect, it } from "vitest";

import { alreadyIn } from "./language";

describe("alreadyIn", () => {
  it("skips text with no letters", () => {
    expect(alreadyIn("👍👍 100%", "en")).toBe(true);
    expect(alreadyIn("https://example.com @rahim", "bn")).toBe(true);
  });
  it("skips text already in the target script", () => {
    expect(alreadyIn("Thanks, very helpful!", "en")).toBe(true);
    expect(alreadyIn("অনেক ধন্যবাদ!", "bn")).toBe(true);
  });
  it("translates the other script and mixed text", () => {
    expect(alreadyIn("অনেক ধন্যবাদ!", "en")).toBe(false);
    expect(alreadyIn("Thanks!", "bn")).toBe(false);
    expect(alreadyIn("ভাই, nice post", "bn")).toBe(false);
  });
});
