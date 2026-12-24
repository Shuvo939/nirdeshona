import { describe, expect, it } from "vitest";

import { pageItems, rangeOf } from "./pagination";

describe("pageItems", () => {
  it("short lists show every page", () => {
    expect(pageItems(2, 4)).toEqual([1, 2, 3, 4]);
    expect(pageItems(1, 1)).toEqual([1]);
  });
  it("long lists show first, last and neighbours with gaps", () => {
    expect(pageItems(6, 16)).toEqual([1, "gap", 5, 6, 7, "gap", 16]);
    expect(pageItems(1, 16)).toEqual([1, 2, "gap", 16]);
    expect(pageItems(16, 16)).toEqual([1, "gap", 15, 16]);
  });
  it("fills a one-page gap instead of hiding it", () => {
    expect(pageItems(4, 16)).toEqual([1, 2, 3, 4, 5, "gap", 16]);
  });
  it("first two and last two pages around the current one (Shuvo's layout)", () => {
    expect(pageItems(5, 10, false, 0, 2)).toEqual([1, 2, "gap", 5, "gap", 9, 10]);
    expect(pageItems(1, 10, false, 0, 2)).toEqual([1, 2, "gap", 9, 10]);
    expect(pageItems(4, 10, false, 0, 2)).toEqual([1, 2, 3, 4, "gap", 9, 10]);
    expect(pageItems(5, 10, false, 0, 1)).toEqual([1, "gap", 5, "gap", 10]);
  });
  it("unknown total: up to the next page, then a gap", () => {
    expect(pageItems(1, null, true)).toEqual([1, 2, "gap"]);
    expect(pageItems(5, null, true)).toEqual([1, "gap", 4, 5, 6, "gap"]);
    expect(pageItems(5, null, false)).toEqual([1, "gap", 4, 5]);
  });
});

describe("rangeOf", () => {
  it("clips to the total", () => {
    expect(rangeOf(2, 20, 312)).toEqual({ from: 21, to: 40 });
    expect(rangeOf(16, 20, 312)).toEqual({ from: 301, to: 312 });
    expect(rangeOf(1, 20, 0)).toEqual({ from: 0, to: 0 });
  });
});
