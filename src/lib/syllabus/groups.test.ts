import { describe, expect, it } from "vitest";

import { groupRank, subjectForGroup } from "./groups";

describe("subjects by group", () => {
  it("keeps common subjects for everyone", () => {
    for (const g of ["science", "commerce", "humanities"]) {
      expect(subjectForGroup("bangla", g, "hsc")).toBe(true);
      expect(subjectForGroup("english-2nd-paper", g, "hsc")).toBe(true);
      expect(subjectForGroup("ict", g, "ssc")).toBe(true);
    }
  });
  it("shows a humanities student their subjects, not physics", () => {
    expect(subjectForGroup("history", "humanities", "hsc")).toBe(true);
    expect(subjectForGroup("civics-and-good-governance", "humanities", "hsc")).toBe(true);
    expect(subjectForGroup("physics", "humanities", "hsc")).toBe(false);
    expect(subjectForGroup("accounting", "humanities", "hsc")).toBe(false);
    expect(subjectForGroup("science", "humanities", "hsc")).toBe(false);
    expect(subjectForGroup("science", "humanities", "ssc")).toBe(true);
  });
  it("shows science and commerce their own", () => {
    expect(subjectForGroup("physics-1st-paper", "science", "hsc")).toBe(true);
    expect(subjectForGroup("history", "science", "hsc")).toBe(false);
    expect(subjectForGroup("finance-and-banking", "commerce", "ssc")).toBe(true);
    expect(subjectForGroup("biology", "commerce", "ssc")).toBe(false);
  });
  it("doesn't filter where groups don't apply", () => {
    expect(subjectForGroup("physics", "humanities", "class-7")).toBe(true);
    expect(subjectForGroup("physics", "humanities", "job")).toBe(true);
    expect(subjectForGroup("physics", null, "hsc")).toBe(true);
  });
  it("ranks the group's own subjects first", () => {
    expect(groupRank("history", "humanities")).toBe(0);
    expect(groupRank("bangla", "humanities")).toBe(1);
    expect(groupRank("physics", "humanities")).toBe(2);
  });
});
