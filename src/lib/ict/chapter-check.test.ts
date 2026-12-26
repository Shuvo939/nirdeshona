import { describe, expect, it } from "vitest";

import { checkChapter, checkDue, checkKey, CHECK_MAX, pickChecks } from "./chapter-check";
import { ALL_LESSONS, CHAPTERS } from "./content";

describe("chapter check", () => {
  it("takes different questions from every lesson, in order", () => {
    for (const c of CHAPTERS) {
      const qs = pickChecks(c.lessons);
      expect(qs.length).toBe(Math.min(CHECK_MAX, c.lessons.reduce((n, l) => n + (l.extra ? 0 : l.checks.filter((q) => !q.beyond).length), 0)));
      expect(new Set(qs).size).toBe(qs.length);
      if (c.lessons.length <= CHECK_MAX) for (const l of c.lessons.filter((x) => !x.extra)) expect(l.checks.some((q) => qs.includes(q))).toBe(true);
    }
  });
  it("has an address no lesson uses", () => {
    expect(ALL_LESSONS.some((x) => x.lesson.slug === "test" || x.lesson.row === "test")).toBe(false);
    expect(checkChapter(checkKey(4))).toBe(4);
    expect(checkChapter("ch4/tables")).toBeNull();
  });
  it("comes after the chapter's last lesson and stops once tried or the next chapter began", () => {
    const ch = [{ n: 1, keys: ["a", "b"] }, { n: 2, keys: ["c", "d"] }];
    const due = (next: string | null, done: string[], tried: string[] = []) => checkDue(ch, next, (k) => done.includes(k), (k) => tried.includes(k));
    expect(due("a", [])).toBeNull();
    expect(due("b", ["a"])).toBeNull();
    expect(due("c", ["a", "b"])).toBe(1);
    expect(due("c", ["a", "b"], ["ch1/test"])).toBeNull();
    expect(due("d", ["a", "b", "c"])).toBeNull();
    expect(due(null, ["a", "b", "c", "d"], ["ch1/test"])).toBe(2);
  });
});
