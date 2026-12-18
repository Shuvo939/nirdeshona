import { describe, expect, it } from "vitest";

import { ownsOrEditor } from "./ownership-rules";

describe("ownsOrEditor", () => {
  it("lets instructors change only their own rows", () => {
    const me = { id: "a", role: "teacher" as const, instructorOnly: true };
    expect(ownsOrEditor(me, "a")).toBe(true);
    expect(ownsOrEditor(me, "b")).toBe(false);
    expect(ownsOrEditor(me, null)).toBe(false);
  });
  it("lets platform staff change anything", () => {
    expect(ownsOrEditor({ id: "a", role: "teacher" }, "b")).toBe(true);
    expect(ownsOrEditor({ id: "a", role: "super_admin", instructorOnly: false }, null)).toBe(true);
  });
  it("gives members nothing that isn't theirs", () => {
    expect(ownsOrEditor({ id: "a", role: "student" }, "b")).toBe(false);
  });
});
