import { describe, expect, it } from "vitest";

import { charLen, cut, duplicateTitles, effective, seoIssues, titleKey } from "./audit";

const base = { title: "A good title", seoTitle: null, seoDescription: null, excerpt: "x".repeat(100), coverKey: "c.jpg", words: 400 };

describe("seo audit", () => {
  it("a healthy post has no issues", () => {
    expect(seoIssues(base)).toEqual([]);
  });
  it("falls back from seo fields to title and excerpt", () => {
    expect(effective({ ...base, seoTitle: "  SEO  " }).title).toBe("SEO");
    expect(effective({ ...base, seoDescription: " ", excerpt: "e  f" }).description).toBe("e f");
  });
  it("flags lengths, cover and thin content", () => {
    expect(seoIssues({ ...base, excerpt: null })).toEqual(["no_description"]);
    expect(seoIssues({ ...base, excerpt: "short" })).toEqual(["short_description"]);
    expect(seoIssues({ ...base, seoDescription: "y".repeat(161) })).toEqual(["long_description"]);
    expect(seoIssues({ ...base, title: "t".repeat(61) })).toEqual(["long_title"]);
    expect(seoIssues({ ...base, coverKey: null, words: 10 }, true)).toEqual(["no_cover", "thin", "duplicate_title"]);
  });
  it("counts Bangla by code point", () => {
    expect(charLen("বাংলা")).toBe(5);
  });
  it("finds duplicate titles per language", () => {
    const d = duplicateTitles([
      { locale: "bn", title: "Same", seoTitle: null },
      { locale: "bn", title: "same ", seoTitle: null },
      { locale: "en", title: "Same", seoTitle: null },
    ]);
    expect(d.has(titleKey({ locale: "bn", title: "Same", seoTitle: null }))).toBe(true);
    expect(d.has(titleKey({ locale: "en", title: "Same", seoTitle: null }))).toBe(false);
  });
  it("cuts with an ellipsis", () => {
    expect(cut("abcdef", 4)).toBe("abc…");
    expect(cut("abc", 4)).toBe("abc");
  });
});
