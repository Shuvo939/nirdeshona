import { describe, expect, it } from "vitest";

import { courseForMe, shelfOf } from "./for-me";

describe("courses for a member's class", () => {
  it("knows each class's shelf", () => {
    expect(["class-6", "class-10", "ssc", "hsc", "class-11", "du-admission", "bcs", "bank-job", "general"].map(shelfOf)).toEqual(["school", "school", "school", "hsc", "hsc", "admission", "jobs", "jobs", null]);
  });
  it("matches the class or its shelf, and leaves out other groups' subjects", () => {
    const me = { level: "hsc", group: "humanities" };
    expect(courseForMe({ levelSlug: "hsc", subjectSlug: "ict", category: "hsc" }, me)).toBe(true);
    expect(courseForMe({ levelSlug: null, category: "hsc" }, me)).toBe(true);
    expect(courseForMe({ levelSlug: "hsc", subjectSlug: "hsc-physics", category: "hsc" }, me)).toBe(false);
    expect(courseForMe({ levelSlug: "ssc", category: "school" }, me)).toBe(false);
    expect(courseForMe({ levelSlug: null, category: "skills" }, me)).toBe(false);
  });
});
