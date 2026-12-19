import { describe, expect, it } from "vitest";

import { defaultLevelId, splitByGroup } from "./quiz-defaults";

const rows = [
  { levelId: "a", levelSlug: "jsc", parentSlug: null, n: 40 },
  { levelId: "b", levelSlug: "ssc-2026", parentSlug: "ssc", n: 10 },
  { levelId: "c", levelSlug: "ssc-2027", parentSlug: "ssc", n: 30 },
  { levelId: "c", levelSlug: "ssc-2027", parentSlug: "ssc", n: 5 },
  { levelId: "d", levelSlug: "hsc", parentSlug: null, n: 3 },
];

describe("defaultLevelId", () => {
  it("prefers the same slug", () => expect(defaultLevelId(rows, { level: "hsc", group: null })).toBe("d"));
  it("falls back to the busiest level below the family", () => expect(defaultLevelId(rows, { level: "ssc", group: "science" })).toBe("c"));
  it("returns nothing without a pick or a match", () => {
    expect(defaultLevelId(rows, null)).toBeUndefined();
    expect(defaultLevelId(rows, { level: "bcs", group: null })).toBeUndefined();
  });
});

describe("splitByGroup", () => {
  const subjects = [{ slug: "history" }, { slug: "bangla" }, { slug: "physics" }, { slug: "chemistry" }];
  it("keeps the group's own subjects first and moves the rest aside", () => {
    const { mine, other } = splitByGroup(subjects, "science", "ssc");
    expect(mine.map((s) => s.slug)).toEqual(["physics", "chemistry", "bangla"]);
    expect(other.map((s) => s.slug)).toEqual(["history"]);
  });
  it("leaves levels without groups alone", () => expect(splitByGroup(subjects, "science", "class-6").other).toEqual([]));
  it("leaves everything when there is no group", () => expect(splitByGroup(subjects, null, "ssc").mine).toHaveLength(4));
});
