import { describe, expect, it } from "vitest";

import { countLeft, findLeft, partsLeft, partsOf, type LessonState } from "./left";

const l = (n: number, i: number) => ({ key: `ch${n}/l${i}`, slug: `l${i}`, title: `L${i}`, parts: ["lab", "written"] as ("lab" | "written")[] });
const outline = [1, 2].map((n) => ({ n, slug: `c${n}`, title: `C${n}`, lessons: [1, 2, 3].map((i) => l(n, i)) }));
const full: LessonState = { done: true, tries: 1, parts: ["lab", "written"] };

describe("what a learner skipped", () => {
  it("names the parts a lesson has", () => {
    expect(partsOf([{ t: "md", md: "x" }, { t: "reveal", q: "a", a: "b" }, { t: "code", lang: "c", code: "" }], 3)).toEqual(["run", "think", "board"]);
  });
  it("is empty for a new learner and for someone who did everything", () => {
    expect(findLeft(outline, {})).toEqual([]);
    const all = Object.fromEntries(outline.flatMap((c) => [...c.lessons.map((x) => [x.key, full] as const), [`ch${c.n}/test`, full] as const]));
    expect(findLeft(outline, all)).toEqual([]);
  });
  it("lists skipped parts of a finished lesson", () => {
    expect(findLeft(outline, { "ch1/l1": { done: true, tries: 0, parts: ["lab"] } })[0].items).toEqual([{ key: "ch1/l1", slug: "l1", title: "L1", jumped: false, parts: ["written", "check"] }]);
  });
  it("claims nothing about parts of lessons finished before they were recorded", () => {
    expect(partsLeft(outline[0].lessons[0], { done: true, tries: 1, parts: null }, new Set())).toEqual([]);
    expect(partsLeft(outline[0].lessons[0], { done: true, tries: 0, parts: null }, new Set())).toEqual(["check"]);
  });
  it("finds a jumped lesson only inside a chapter that was started, and never a locked one", () => {
    const s = { "ch2/l3": full, "ch2/test": full };
    expect(findLeft(outline, s).map((g) => [g.n, g.items.map((i) => i.key), g.check])).toEqual([[2, ["ch2/l1", "ch2/l2"], false]]);
    expect(findLeft(outline, s, { locked: (k) => k === "ch2/l1" })[0].items).toHaveLength(1);
  });
  it("finds a chapter check left out once the chapter's last lesson is done", () => {
    const g = findLeft(outline, { "ch1/l1": full, "ch1/l2": full, "ch1/l3": full });
    expect(g).toEqual([{ n: 1, slug: "c1", title: "C1", items: [], check: true }]);
    expect(countLeft(g)).toEqual({ jumped: 0, unfinished: 0, checks: 1, all: 1 });
  });
  it("leaves out parts the learner has switched off", () => {
    expect(partsLeft(outline[0].lessons[0], { done: true, tries: 1, parts: [] }, new Set(["lab"]))).toEqual(["written"]);
  });
});
