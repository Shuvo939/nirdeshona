import { describe, expect, it } from "vitest";

import { likePattern, searchWords, stemOf, searchVariants } from "./variants";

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

describe("words", () => {
  it("takes off common Bangla endings but keeps short words whole", () => {
    expect(stemOf("গেটের")).toBe("গেট");
    expect(stemOf("সংবিধানের")).toBe("সংবিধান");
    expect(stemOf("ঘর")).toBe("ঘর");
    expect(stemOf("gate")).toBe("gate");
  });
  it("splits a query and drops joining words", () => {
    expect(searchWords("তথ্য ও যোগাযোগ")).toEqual(["তথ্য", "যোগাযোগ"]);
    expect(searchWords("ও")).toEqual(["ও"]);
  });
});
