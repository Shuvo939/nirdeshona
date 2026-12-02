import { describe, expect, it } from "vitest";

import { likePattern, searchVariants } from "./variants";

describe("searchVariants", () => {
  it("returns both spellings of য়", () => {
    const v = searchVariants("ভয়");
    expect(v).toContain("ভয়");
    expect(v).toContain("ভয়");
  });
  it("keeps plain text as one variant", () => {
    expect(searchVariants("  exam   guide ")).toEqual(["exam guide"]);
  });
  it("escapes LIKE wildcards", () => {
    expect(likePattern("50%_a")).toBe("%50\\%\\_a%");
  });
});
