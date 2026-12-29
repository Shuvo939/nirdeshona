import { describe, expect, it } from "vitest";

import { bundleParts, judgeSize } from "./worker-size";

describe("the size guard", () => {
  const parts = { "Next.js": 4_000_000 };
  it("names the part of each module", () => {
    const got = bundleParts('head;__commonJS({"a/.next/server/chunks/ssr/x.js"(){}});__commonJS({".open-next/node_modules/next/dist/y.js"(){}});');
    expect(Object.keys(got).sort()).toEqual(["Next.js", "our pages (ssr chunks)", "the rest"]);
  });
  it("red at more than 10% over the budget or at 55 MiB, and says what grew", () => {
    const budget = { handler: 40_000_000, total: 42_000_000, parts };
    expect(judgeSize({ handler: 43_900_000, total: 46_000_000, parts }, budget).ok).toBe(true);
    const big = judgeSize({ handler: 44_100_000, total: 46_000_000, parts: { "Next.js": 8_100_000 } }, budget);
    expect(big.ok).toBe(false);
    expect(big.lines.join("\n")).toContain("Next.js  (+4.10 MB)");
    expect(judgeSize({ handler: 40_000_000, total: 55 * 1024 * 1024, parts }, budget).ok).toBe(false);
  });
});
