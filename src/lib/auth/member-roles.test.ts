import { describe, expect, it } from "vitest";

import { isCreator, memberRolesOf, staffLevel } from "./member-roles";

describe("member roles", () => {
  it("combines grants with what workflows imply", () => {
    expect(memberRolesOf({ granted: ["writer"], role: "student", tutorVerified: true })).toEqual(["writer", "tutor"]);
    expect(memberRolesOf({ granted: [], role: "student", writerSince: new Date() })).toEqual(["writer"]);
    expect(memberRolesOf({ granted: ["bogus"], role: "student" })).toEqual([]);
    expect(memberRolesOf({ granted: ["tutor"], role: "student", tutorVerified: false })).toEqual([]);
  });
  it("gives staff the teacher and writer roles", () => {
    expect(memberRolesOf({ granted: [], role: "teacher" })).toEqual(["teacher"]);
    expect(memberRolesOf({ granted: null, role: "editor" })).toEqual(["teacher", "writer"]);
  });
  it("lets a granted teacher work in the console's exam tools", () => {
    expect(staffLevel("student", ["teacher"])).toBe("teacher");
    expect(staffLevel("student", ["writer"])).toBe("student");
    expect(staffLevel("admin", ["teacher"])).toBe("admin");
  });
  it("knows who is a creator", () => {
    expect(isCreator([])).toBe(false);
    expect(isCreator(["tutor"])).toBe(true);
  });
});
