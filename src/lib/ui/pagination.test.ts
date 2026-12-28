import { describe, expect, it } from "vitest";

import { pageItems } from "./pagination";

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
    expect(pageItems(5, 10, 0, 2)).toEqual([1, 2, "gap", 5, "gap", 9, 10]);
    expect(pageItems(1, 10, 0, 2)).toEqual([1, 2, "gap", 9, 10]);
    expect(pageItems(4, 10, 0, 2)).toEqual([1, 2, 3, 4, "gap", 9, 10]);
    expect(pageItems(5, 10, 0, 1)).toEqual([1, "gap", 5, "gap", 10]);
  });
  it("the sample: page 5 of 9", () => {
    expect(pageItems(5, 9, 0, 2)).toEqual([1, 2, "gap", 5, "gap", 8, 9]);
  });
});
