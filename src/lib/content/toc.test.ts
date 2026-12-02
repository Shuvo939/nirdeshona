import { describe, expect, it } from "vitest";

import { extractToc, headingSlug } from "./toc";

describe("toc", () => {
  it("keeps Bangla letters and vowel signs", () => {
    expect(headingSlug("ভর্তি পরীক্ষার প্রস্তুতি!")).toBe("ভর্তি-পরীক্ষার-প্রস্তুতি");
  });
  it("extracts h2/h3, skips code fences and dedupes ids", () => {
    const md = "# Title\n## Intro\ntext\n```\n## not a heading\n```\n### **Step** one\n## Intro";
    expect(extractToc(md)).toEqual([
      { id: "intro", text: "Intro", level: 2 },
      { id: "step-one", text: "Step one", level: 3 },
      { id: "intro-2", text: "Intro", level: 2 },
    ]);
  });
});
