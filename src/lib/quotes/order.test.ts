import { describe, expect, it } from "vitest";

import { rankFeed, type RankCandidate } from "@/lib/blog/rank";

import { distance, fuzzyIds, wordKeys } from "./fuzzy";
import { apart, ownLanguageFirst } from "./order";
import { isQuiet } from "./quiet";

const row = (id: string, text: string) => ({ id, words: wordKeys(text) });

describe("a search with a slip in it", () => {
  const rows = [row("tagore", "রবীন্দ্রনাথ ঠাকুর Rabindranath Tagore"), row("einstein", "আলবার্ট আইনস্টাইন Albert Einstein"), row("nazrul", "কাজী নজরুল ইসলাম Kazi Nazrul Islam")];
  it("finds the author with a letter wrong or missing, and with an ending", () => {
    for (const q of ["রবিন্দ্রনাথ", "রবীন্দনাথ", "Rabindranth", "রবিন্দ্রনাথের"]) expect(fuzzyIds(q, rows, 5)).toEqual(["tagore"]);
    expect(fuzzyIds("আইনষ্টাইন", rows, 5)).toEqual(["einstein"]);
    expect(fuzzyIds("Einstien", rows, 5)).toEqual(["einstein"]);
  });
  it("does not guess when a word is something else, or too short", () => {
    expect(fuzzyIds("ক্রিকেট", rows, 5)).toEqual([]);
    expect(fuzzyIds("Tagore cricket", rows, 5)).toEqual([]);
    expect(distance("abcdef", "uvwxyz", 2)).toBe(3);
  });
});

describe("the last touches on the order", () => {
  it("never the same author twice in a row while another is left", () => {
    const out = apart(["a1", "a2", "a3", "b1", "c1"], (x) => x[0]);
    expect(out).toEqual(["a1", "b1", "a2", "c1", "a3"]);
    expect(apart(["a1", "a2"], (x) => x[0])).toEqual(["a1", "a2"]);
  });
  it("keeps the page's language in front, with one of the other now and then", () => {
    const own = Array.from({ length: 8 }, (_, i) => ({ id: `bn${i}`, locale: "bn" }));
    const out = ownLanguageFirst([{ id: "en0", locale: "en" }, { id: "en1", locale: "en" }, ...own], "bn").map((x) => x.id);
    expect(out[0]).toBe("bn0");
    expect(out.indexOf("en0")).toBe(6);
    expect(out).toHaveLength(10);
  });
  it("knows what must not be learned from", () => {
    expect(isQuiet({ categorySlug: "religion" })).toBe(true);
    expect(isQuiet({ categorySlug: "life", tags: ["politics"] })).toBe(true);
    expect(isQuiet({ categorySlug: "life" }, { quiet: true })).toBe(true);
    expect(isQuiet({ categorySlug: "life", tags: ["courage"] }, { quiet: false })).toBe(false);
  });
  it("a taste in posts does not order quotes, nor the other way round", () => {
    const c = (id: string, topic: string, kind: "quote" | "post"): RankCandidate => ({ id, categorySlug: topic, topics: [topic], authorId: null, publishedAt: null, views: 0, reactions: 0, comments: 0, saves: 0, kind });
    const quotes = [c("a", "say:love", "quote"), c("b", "say:courage", "quote")];
    const o = { now: Date.UTC(2026, 11, 28), seed: "s" };
    expect(rankFeed(quotes, { cats: { "say:courage": 10, love: 500 } }, o)[0]).toBe("b");
    expect(rankFeed(quotes, { cats: { "say:love": 10, courage: 500 } }, o)[0]).toBe("a");
  });
});
