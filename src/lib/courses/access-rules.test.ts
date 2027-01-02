import { describe, expect, it } from "vitest";

import { hasPro, lessonOpen, proSplit, toolOpen } from "./access-rules";

const free = { pro: false, preview: false };
const pro = { pro: true, preview: false };
const preview = { pro: true, preview: true };

describe("lessonOpen", () => {
  it("free course opens everything", () => expect(lessonOpen("free", pro, "free")).toBe(true));
  it("pro course locks for free learners but not previews", () => {
    expect(lessonOpen("pro", free, "free")).toBe(false);
    expect(lessonOpen("pro", preview, "free")).toBe(true);
    expect(lessonOpen("pro", free, "pro")).toBe(true);
  });
  it("mixed course locks only Pro lessons", () => {
    expect(lessonOpen("mixed", free, "free")).toBe(true);
    expect(lessonOpen("mixed", pro, "free")).toBe(false);
    expect(lessonOpen("mixed", pro, "pro")).toBe(true);
  });
});

describe("toolOpen and hasPro", () => {
  it("locks listed tools in a mixed course", () => {
    expect(toolOpen("mixed", ["labs"], "labs", "free")).toBe(false);
    expect(toolOpen("mixed", ["labs"], "tests", "free")).toBe(true);
    expect(toolOpen("pro", [], "tests", "free")).toBe(false);
    expect(toolOpen("pro", [], "tests", "pro")).toBe(true);
  });
  it("knows when a course sells something", () => {
    expect(hasPro("free", [pro], ["labs"])).toBe(false);
    expect(hasPro("mixed", [free], [])).toBe(false);
    expect(hasPro("mixed", [free], ["tests"])).toBe(true);
    expect(hasPro("pro", [], [])).toBe(true);
  });
});

describe("proSplit", () => {
  const chapters = [["a", "b", "c"], ["d", "e", "f"], ["g"]];
  it("leaves the first lessons of every chapter free", () => expect(proSplit(chapters, 2, false)).toEqual(["c", "f"]));
  it("leaves the first chapter whole when asked", () => expect(proSplit(chapters, 1, true)).toEqual(["e", "f"]));
  it("can make everything Pro", () => expect(proSplit(chapters, 0, false)).toHaveLength(7));
});
