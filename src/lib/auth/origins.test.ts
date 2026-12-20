import { describe, expect, it } from "vitest";

import { safeNextPath } from "./cookies";
import { trustedOrigins } from "./origins";

describe("trustedOrigins", () => {
  it("is exact in production: no wildcard anyone could register", () => {
    const list = trustedOrigins("https://nirdeshona.com");
    expect(list).toEqual(["https://nirdeshona.com", "https://www.nirdeshona.com", "https://admin.nirdeshona.com", "https://blog.nirdeshona.com"]);
    expect(list.some((o) => o.includes("*"))).toBe(false);
  });
  it("adds the deployed site (staging) and localhost only for local development", () => {
    expect(trustedOrigins("https://nd-staging.example.workers.dev/")).toContain("https://nd-staging.example.workers.dev");
    expect(trustedOrigins("https://nd-staging.example.workers.dev")).not.toContain("http://localhost:*");
    expect(trustedOrigins("http://localhost:3000")).toContain("http://localhost:*");
    expect(trustedOrigins("not a url")).toEqual(["https://nirdeshona.com", "https://www.nirdeshona.com", "https://admin.nirdeshona.com", "https://blog.nirdeshona.com"]);
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths with their query and hash", () => {
    expect(safeNextPath("/bn/exams/abc?x=1#top", "/bn")).toBe("/bn/exams/abc?x=1#top");
    expect(safeNextPath("/", "/bn")).toBe("/");
  });
  it("refuses anything that leaves the site", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "/\\/evil.com", "/\t/evil.com", "/\n/evil.com", "https://evil.com", "evil.com", "javascript:alert(1)", "", undefined, 42]) {
      expect(safeNextPath(bad, "/bn")).toBe("/bn");
    }
  });
});
