import { describe, expect, it } from "vitest";

import { dedupeKey, normalizeText, questionHash } from "./dedupe";

describe("normalizeText", () => {
  it("drops Markdown, punctuation, case and extra spaces", () => {
    expect(normalizeText("**What** is  the _capital_ of Bangladesh?")).toBe("what is the capital of bangladesh");
  });
  it("treats Bangla and ASCII digits alike and drops the দাঁড়ি", () => {
    expect(normalizeText("২০২৪ সালে কী হয়েছিল।")).toBe(normalizeText("2024 সালে কী হয়েছিল"));
  });
  it("keeps link text and removes images", () => {
    expect(normalizeText("See [the map](https://x.y) ![m](a.png) now")).toBe("see the map now");
  });
});

describe("dedupeKey / questionHash", () => {
  it("ignores option order", async () => {
    expect(await questionHash("Which is a prime?", ["4", "7", "9"])).toBe(await questionHash("Which is a prime ?", ["9", "4", "7"]));
  });
  it("tells apart a shared stem with different options", async () => {
    expect(await questionHash("নিচের কোনটি সঠিক?", ["ক", "খ"])).not.toBe(await questionHash("নিচের কোনটি সঠিক?", ["গ", "ঘ"]));
  });
  it("has no hash for empty text", async () => {
    expect(await questionHash("  **  ")).toBeNull();
    expect(dedupeKey("Hi", [])).toBe("hi");
  });
});
