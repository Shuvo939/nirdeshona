import { describe, expect, it } from "vitest";

import { mostToMark } from "./mark-cost";

const top = [{ id: "m", type: "mcq_single" }, { id: "c", type: "creative" }, { id: "w", type: "written" }, { id: "e", type: "comprehension" }];
const children = ["a", "b", "d", "f"].map((id) => ({ id, parentId: "c" }));
const ai = new Set(["a", "b", "d", "f", "w", "c", "e"]);

describe("mostToMark", () => {
  it("counts the parts of a creative question, not the passage, and never an empty passage", () => {
    expect(mostToMark(top, children, ai, null)).toBe(5);
    expect(mostToMark(top, children, new Set(["d", "f"]), null)).toBe(2);
  });
  it("takes the heaviest draw of a random exam", () => {
    expect(mostToMark(top, children, ai, 1)).toBe(4);
    expect(mostToMark(top, children, ai, 2)).toBe(5);
    expect(mostToMark(top, children, ai, 9)).toBe(5);
  });
  it("is nothing for an objective exam", () => {
    expect(mostToMark([top[0]], [], new Set(), null)).toBe(0);
  });
});
