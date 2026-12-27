import { describe, expect, it } from "vitest";

import { chosenSubjects, needsSubjects, subjectChoices, subjectOrder, takesSubject } from "./choices";

const arts = { level: "hsc", group: "humanities", subjects: ["economics", "logic", "islamic-history"] };

describe("a student's own subjects", () => {
  it("asks only where students differ", () => {
    expect(subjectChoices("hsc", "humanities")!.choose.map((x) => x.slug)).toContain("civics");
    expect(subjectChoices("ssc", "science")!.all.map((x) => x.slug)).toContain("physics");
    expect(subjectChoices("ssc", "science")!.choose.map((x) => x.slug)).toEqual(expect.arrayContaining(["biology", "higher-math", "agriculture"]));
    expect(subjectChoices("class-8", null)).toBeNull();
    expect(subjectChoices("hsc", null)).toBeNull();
    expect(needsSubjects({ level: "hsc", group: "humanities", subjects: ["english", "ict"] })).toBe(true); // an old "focus" answer isn't a choice
    expect(needsSubjects(arts)).toBe(false);
    expect(needsSubjects({ level: "job", group: null })).toBe(false);
  });
  it("shows what they take, never what a classmate takes", () => {
    const takes = (s: string) => takesSubject(s, arts);
    expect(["economics", "logic", "islamic-history", "bangla", "english", "ict"].every(takes)).toBe(true);
    expect(["civics", "history", "geography", "physics", "accounting"].some(takes)).toBe(false);
    expect(takesSubject("hsc-civics", arts)).toBe(false);
    expect(takesSubject("hsc-economics", arts)).toBe(true);
    expect(takesSubject(null, arts)).toBe(true);
  });
  it("a fourth subject outside the group is theirs too", () => {
    expect(takesSubject("psychology", { level: "hsc", group: "science", subjects: ["biology", "psychology"] })).toBe(true);
    expect(takesSubject("higher-math", { level: "ssc", group: "science", subjects: ["biology", "agriculture"] })).toBe(false);
  });
  it("before they choose, and in other classes, the group decides", () => {
    expect(takesSubject("civics", { level: "hsc", group: "humanities" })).toBe(true);
    expect(takesSubject("civics", arts, "ssc")).toBe(true);
    expect(takesSubject("physics", arts, "ssc")).toBe(false);
    expect(chosenSubjects({ level: "hsc", group: "science", subjects: ["civics", "biology"] })).toEqual(["biology"]); // left from another group
  });
  it("lists start with Bangla", () => {
    expect(["ict", "economics", "bangla", "english"].sort((a, b) => subjectOrder(a) - subjectOrder(b))).toEqual(["bangla", "english", "ict", "economics"]);
  });
});
