import { describe, expect, it } from "vitest";

import { pageItems } from "./pagination";

describe("pageItems", () => {
  it("hides nothing while every page fits", () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(1, 4)).toEqual([1, 2, 3, 4]);
    expect(pageItems(3, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pageItems(1, 10, { all: 10 })).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("the sample: first two, the open page, last two", () => {
    expect(pageItems(5, 9)).toEqual([1, 2, "gap", 5, "gap", 8, 9]);
  });
  it("three together at the end one stands at", () => {
    expect(pageItems(1, 9)).toEqual([1, 2, 3, "gap", 8, 9]);
    expect(pageItems(2, 9)).toEqual([1, 2, 3, "gap", 8, 9]);
    expect(pageItems(9, 9)).toEqual([1, 2, "gap", 7, 8, 9]);
  });
  it("fills a one-page gap instead of hiding it", () => {
    expect(pageItems(4, 9)).toEqual([1, 2, 3, 4, "gap", 8, 9]);
    expect(pageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("neighbours too where there is room", () => {
    expect(pageItems(8, 16, { all: 10, around: 1 })).toEqual([1, 2, "gap", 7, 8, 9, "gap", 15, 16]);
  });
  it("never more than seven pages, or six and a gap, on a phone", () => {
    for (let n = 1; n <= 40; n++) for (let p = 1; p <= n; p++) {
      const it = pageItems(p, n);
      expect(it.filter((x) => x !== "gap").length + it.filter((x) => x === "gap").length / 2).toBeLessThanOrEqual(7);
      expect(it).toContain(p);
    }
  });
});
