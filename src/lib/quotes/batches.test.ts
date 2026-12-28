import { describe, expect, it } from "vitest";

import { AUTHORS, TAGS } from "../../../scripts/content/quote-authors";
import { BATCHES, quoteSeedId, staffNoteOf } from "../../../scripts/content/quotes-checked";
import { authorKey } from "./authors";
import { textKey } from "./text-key";

const ALL = Object.values(BATCHES).flat();
const HOLY = /কুরআন|হাদিস|Quran|Hadith/;

describe("the quote batches", () => {
  it("each names a known author, known tags, a topic and three places it is used", () => {
    const names = new Set(AUTHORS.flatMap((a) => [a.bn, a.en, ...(a.also ?? [])]).map(authorKey));
    const tags = new Set(TAGS.map((t) => t[0]));
    for (const q of ALL) {
      expect(names.has(authorKey(q.author)), q.author).toBe(true);
      expect(q.tags.length, q.text).toBeGreaterThan(0);
      expect(q.tags.filter((t) => !tags.has(t)), q.text).toEqual([]);
      expect(q.category, q.text).toBeTruthy();
      expect(q.n, q.text).toBeGreaterThanOrEqual(3);
      expect(q.places, q.text).toHaveLength(3);
      expect(staffNoteOf(q)).toContain(q.places[2]);
    }
  });
  it("gives a source and a page to what goes live, and a reason to what waits", () => {
    for (const q of ALL) {
      if (q.state === "unsure") expect(q.note, q.text).toBeTruthy();
      else {
        expect(q.source, q.text).toBeTruthy();
        expect(q.url, q.text).toMatch(/^https:\/\/\S+$/);
      }
    }
  });
  it("has no quote twice, clean ends and an id of its own for each", () => {
    expect(new Set(ALL.map((q) => textKey(q.text))).size).toBe(ALL.length);
    expect(new Set(ALL.map(quoteSeedId)).size).toBe(ALL.length);
    for (const q of ALL) expect(q.text).toMatch(/^\S[\s\S]*[^\s,;—:]$/);
  });
  it("gives the verse or number, the translator and the quiet tag of every holy text", () => {
    const holy = ALL.filter((q) => HOLY.test(q.author) && q.state !== "unsure");
    expect(holy.length).toBeGreaterThan(50);
    for (const q of holy) {
      expect(q.source, q.text).toMatch(/[0-9০-৯]+/);
      expect(q.translator, q.text).toBeTruthy();
      expect(q.tags, q.text).toContain("faith");
    }
  });
  it("takes at most fifteen from an author whose works are still in copyright", () => {
    const year = new Date().getFullYear();
    // Sixty years after the author's death, the law of Bangladesh.
    const recent = new Set(AUTHORS.filter((a) => a.born && a.born[0] > 1850 && (!a.died || a.died[0] + 60 >= year)).flatMap((a) => [a.bn, a.en]).map(authorKey));
    const count = new Map<string, number>();
    for (const q of ALL.filter((x) => recent.has(authorKey(x.author)))) count.set(q.author, (count.get(q.author) ?? 0) + 1);
    for (const [who, n] of count) expect(n, who).toBeLessThanOrEqual(15);
  });
  it("no name belongs to two authors", () => {
    const seen = new Map<string, string>();
    for (const a of AUTHORS) for (const k of new Set([a.bn, a.en, ...(a.also ?? [])].map(authorKey))) (expect(seen.get(k), `${a.slug} / ${k}`).toBeUndefined(), seen.set(k, a.slug));
  });
});
