import katex from "katex";
import "katex/contrib/mhchem";
import { describe, expect, it } from "vitest";

import { MATH_GROUPS, plainTex, previewTex } from "./templates";

describe("equation templates", () => {
  it("every button renders in KaTeX (mhchem included)", () => {
    const bad: string[] = [];
    for (const g of MATH_GROUPS)
      for (const it of g.items) {
        try {
          katex.renderToString(previewTex(it.tex), { throwOnError: true, strict: "ignore" });
        } catch (e) {
          bad.push(`${g.id}: ${it.tex} — ${(e as Error).message.slice(0, 80)}`);
        }
      }
    expect(bad).toEqual([]);
  });
  it("fills boxes", () => {
    expect(previewTex("\\frac{#?}{#?}")).toBe("\\frac{\\square}{\\square}");
    expect(plainTex("x^{#?}")).toBe("x^{}");
  });
  it("has unique groups", () => {
    expect(new Set(MATH_GROUPS.map((g) => g.id)).size).toBe(MATH_GROUPS.length);
  });
});
