import { describe, expect, it, vi } from "vitest";

import { search } from "@/lib/help/search";

import { guidePages } from "./guides";

vi.mock("server-only", () => ({}));

describe("guidePages", () => {
  it("has the public docs in each language with site-relative paths", async () => {
    for (const locale of ["bn", "en"] as const) {
      const pages = await guidePages(locale);
      expect(pages.every((p) => p.body.length > 20)).toBe(true);
      expect(pages.length).toBeGreaterThan(10);
      for (const p of pages) expect(p.path).toMatch(/^\/docs\//);
      expect(pages.some((p) => p.path.startsWith("/docs/team"))).toBe(false);
    }
  });
  it("finds the revision guide from a plain query", async () => {
    expect(search("রিভিশন কীভাবে কাজ করে", await guidePages("bn"), 3).map((h) => h.doc.id)).toContain("learners/results-revision");
    expect(search("how does revision work", await guidePages("en"), 3).map((h) => h.doc.id)).toContain("learners/results-revision");
  });
});
