import { describe, expect, it } from "vitest";

import { anniversaries, authorKey, authorKeys, authorSlug, lifeText } from "./authors";

describe("authorKey", () => {
  it("one key for the spellings of one person", () => {
    expect(authorKey("আলবার্ট আইনষ্টাইন")).toBe(authorKey("আলবার্ট আইনস্টাইন"));
    expect(authorKey("লালন শাহ্")).toBe(authorKey("লালন শাহ"));
    expect(authorKey("কাজী  নজরুল ইসলাম")).toBe(authorKey("কাজি নজরুল ইসলাম"));
    expect(authorKey("René Descartes")).toBe(authorKey("rene descartes"));
    expect(authorKey("A. P. J. Abdul Kalam")).toBe(authorKey("APJ Abdul Kalam"));
  });
  it("different people stay different", () => {
    expect(authorKey("জীবনানন্দ দাশ")).not.toBe(authorKey("চিত্তরঞ্জন দাশ"));
    expect(new Set(["কলম", "কালাম", "কমল"].map(authorKey)).size).toBe(3);
  });
  it("every spelling of an author is a key", () => {
    expect(authorKeys({ nameBn: "লালন", nameEn: "Lalon", aliases: ["লালন ফকির", ""] })).toHaveLength(3);
  });
});

it("writes an address and a life", () => {
  expect(authorSlug("René Descartes")).toBe("rene-descartes");
  expect(authorSlug("লালন")).toBe("");
  expect(lifeText({ bornYear: 1861, diedYear: 1941 }, "bn")).toBe("১৮৬১–১৯৪১");
  expect(lifeText({ bornYear: -470, diedYear: -399 }, "en")).toBe("470–399 BC");
  expect(lifeText({ bornYear: -4, diedYear: 65 }, "en")).toBe("4 BC–65");
  expect(lifeText({ bornYear: null, diedYear: null }, "bn")).toBe("");
});

it("finds whose day it is", () => {
  const a = { bornDay: "05-07", diedDay: "08-07" };
  expect(anniversaries([a], "08-07")).toEqual([{ author: a, what: "died" }]);
  expect(anniversaries([a], "01-01")).toEqual([]);
});
