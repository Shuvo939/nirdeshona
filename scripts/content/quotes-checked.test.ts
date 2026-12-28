import { describe, expect, it } from "vitest";

import { authorKey } from "../../src/lib/quotes/authors";
import { textKey } from "../../src/lib/quotes/text-key";
import { AUTHORS, TAGS } from "./quote-authors";
import { CHECKED, quoteSeedId } from "./quotes-checked";

describe("the checked quotes", () => {
  it("each names its author, source and the page it was read on", () => {
    const names = new Set(AUTHORS.flatMap((a) => [a.bn, a.en, ...(a.also ?? [])]).map(authorKey));
    const tags = new Set(TAGS.map((t) => t[0]));
    for (const q of CHECKED) {
      expect(names.has(authorKey(q.author)), q.author).toBe(true);
      expect(q.source, q.text).toBeTruthy();
      expect(q.url, q.text).toMatch(/^https:\/\/\S+$/);
      expect(q.tags.length, q.text).toBeGreaterThan(0);
      expect(q.tags.filter((t) => !tags.has(t)), q.text).toEqual([]);
      expect(["literature", "philosophy", "inspiration"]).toContain(q.category);
    }
  });
  it("has no quote twice and keeps every id apart", () => {
    expect(new Set(CHECKED.map((q) => textKey(q.text))).size).toBe(CHECKED.length);
    expect(new Set(CHECKED.map(quoteSeedId)).size).toBe(CHECKED.length);
  });
  it("gives the verse or number, and the translator, of every holy text", () => {
    for (const q of CHECKED.filter((x) => /কুরআন|Quran|Hadith/.test(x.author))) {
      expect(q.source).toMatch(/[0-9০-৯]+/);
      expect(q.translator, q.text).toBeTruthy();
      expect(q.tags).toContain("faith");
    }
  });
  it("no name belongs to two authors", () => {
    const seen = new Map<string, string>();
    for (const a of AUTHORS) for (const k of new Set([a.bn, a.en, ...(a.also ?? [])].map(authorKey))) (expect(seen.get(k), `${a.slug} / ${k}`).toBeUndefined(), seen.set(k, a.slug));
  });
});
