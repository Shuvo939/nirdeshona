import { describe, expect, it } from "vitest";

import { search } from "@/lib/help/search";

import { guidePages } from "./guides";

describe("guidePages", () => {
  it("has the public docs in each language with site-relative paths", () => {
    for (const locale of ["bn", "en"] as const) {
      const pages = guidePages(locale);
      expect(pages.length).toBeGreaterThan(10);
      for (const p of pages) expect(p.path).toMatch(/^\/docs\//);
      expect(pages.some((p) => p.path.startsWith("/docs/team"))).toBe(false);
    }
  });
  it("finds the revision guide from a plain query", () => {
    expect(search("রিভিশন কীভাবে কাজ করে", guidePages("bn"), 3).map((h) => h.doc.id)).toContain("learners/results-revision");
    expect(search("how does revision work", guidePages("en"), 3).map((h) => h.doc.id)).toContain("learners/results-revision");
  });
});
