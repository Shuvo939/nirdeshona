import { describe, expect, it } from "vitest";

import { courseFacets, filterCourses, NO_CLASS, parsePick } from "./filter";

const c = (id: string, levelSlug: string | null, subjectSlug: string | null, difficulty = "beginner", access = "free") => ({ id, levelSlug, subjectSlug, difficulty, access });
const LIST = [c("eng", "ssc", "english"), c("math", "ssc", "math"), c("ict", "hsc", "ict", "intermediate", "mixed"), c("phy", "hsc", "physics"), c("his", "hsc", "history"), c("job", "job", "gk"), c("smart", null, null)];
const ids = (l: { id: string }[]) => l.map((x) => x.id);

describe("the courses filter", () => {
  it("filters by class, group, subject, access and level together", () => {
    expect(ids(filterCourses(LIST, { class: "hsc" }))).toEqual(["ict", "phy", "his"]);
    expect(ids(filterCourses(LIST, { class: "hsc", group: "humanities" }))).toEqual(["ict", "his"]);
    expect(ids(filterCourses(LIST, { class: "hsc", access: "pro" }))).toEqual(["ict"]);
    expect(ids(filterCourses(LIST, { class: NO_CLASS }))).toEqual(["smart"]);
    expect(ids(filterCourses(LIST, { level: "intermediate" }))).toEqual(["ict"]);
  });

  it("offers a group only where it changes the list", () => {
    expect(courseFacets(LIST, { class: "hsc" }).groups.map((g) => [g.group, g.n])).toEqual([["science", 2], ["commerce", 1], ["humanities", 2]]);
    expect(courseFacets([LIST[2]], { class: "hsc" }).groups).toEqual([]);
    expect(courseFacets(LIST, {}).groups).toEqual([]);
    expect(courseFacets(LIST, { class: "job" }).groups).toEqual([]);
  });

  it("shows no tab or chip with a single choice", () => {
    const f = courseFacets(LIST.slice(0, 2), {});
    expect([f.classes.size, f.access.size, f.levels.size]).toEqual([0, 0, 0]);
    expect([...f.subjects.keys()]).toEqual(["english", "math"]);
  });

  it("drops words it does not know", () => {
    const q: Record<string, string> = { group: "x", access: "gold", level: "advanced" };
    expect(parsePick((k) => q[k])).toEqual({ class: undefined, group: undefined, subject: undefined, access: undefined, level: "advanced", cat: undefined });
  });
});
