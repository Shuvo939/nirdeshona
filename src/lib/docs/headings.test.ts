import { describe, expect, it } from "vitest";

import { headingsOf, slugify } from "./headings";

describe("headingsOf", () => {
  it("numbers repeats, keeps Bangla and skips code fences", () => {
    const h = headingsOf("## ধাপ ১\ntext\n```\n## not\n```\n### ধাপ ১\n## Done!");
    expect(h).toEqual([
      { depth: 2, id: "ধাপ-১", text: "ধাপ ১" },
      { depth: 3, id: "ধাপ-১-2", text: "ধাপ ১" },
      { depth: 2, id: "done", text: "Done!" },
    ]);
    expect(slugify("!!")).toBe("section");
  });
});
