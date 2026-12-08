import { describe, expect, it } from "vitest";

import { chunk, protect, restore } from "./translate-md";

const SAMPLE = [
  "## পরিকল্পনা",
  "",
  "প্রতিদিন `২ ঘণ্টা` পড়ুন। বিস্তারিত [এখানে](https://example.com/a_(b)) দেখুন, অথবা https://nirdeshona.com ঘুরে আসুন।",
  "",
  "![](articles/2026/plan.png)",
  "",
  "::exercise[ssc-math-1]",
  "",
  "```js",
  "const x = 1;",
  "```",
].join("\n");

describe("protect / restore", () => {
  it("hides code, embeds, images, link targets and URLs, and puts them back unchanged", () => {
    const p = protect(SAMPLE);
    expect(p.text).not.toContain("example.com");
    expect(p.text).not.toContain("::exercise");
    expect(p.text).not.toContain("const x");
    expect(p.text).not.toContain("plan.png");
    expect(p.text).toMatch(/\[এখানে⟦\d+⟧ দেখুন/);
    expect(restore(p.text, p.tokens)).toBe(SAMPLE);
  });

  it("survives a translation that moves placeholders around", () => {
    const p = protect("Read [this](https://a.b/c) and `x`.");
    const translated = p.text.replace("Read", "পড়ুন").replace("and", "এবং");
    expect(restore(translated, p.tokens)).toBe("পড়ুন [this](https://a.b/c) এবং `x`.");
  });

  it("rejects a translation that dropped or doubled a placeholder", () => {
    const p = protect("See `a` and `b`.");
    expect(restore(p.text.replace("⟦1⟧", ""), p.tokens)).toBeNull();
    expect(restore(`${p.text} ⟦0⟧`, p.tokens)).toBeNull();
    expect(restore(`${p.text} ⟦9⟧`, p.tokens)).toBeNull();
  });

  it("handles a placeholder nested inside a later one", () => {
    const md = "[label](https://x.y/`q`)";
    const p = protect(md);
    expect(restore(p.text, p.tokens)).toBe(md);
  });
});

describe("chunk", () => {
  it("keeps short text in one piece", () => {
    expect(chunk("a\n\nb")).toEqual(["a\n\nb"]);
  });
  it("splits at blank lines under the limit and never inside a block", () => {
    const para = "x".repeat(30);
    const parts = chunk(Array(10).fill(para).join("\n\n"), 100);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(100);
    expect(parts.join("\n\n")).toBe(Array(10).fill(para).join("\n\n"));
  });
  it("keeps an oversized block whole", () => {
    const big = "y".repeat(500);
    expect(chunk(`a\n\n${big}\n\nb`, 100)).toEqual(["a", big, "b"]);
  });
});
