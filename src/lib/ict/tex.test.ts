import katex from "katex";
import { describe, expect, it } from "vitest";

import { CHAPTERS } from "./content";
import { booleanTex, mathMd, mathParts } from "./tex";

describe("course maths", () => {
  it("typesets the notation lessons use", () => {
    expect(mathMd("2×16² + 10×16¹ + 15×16⁰")).toBe("$2 \\times 16^{2} + 10 \\times 16^{1} + 15 \\times 16^{0}$");
    expect(mathMd("(2AF)₁₆ এর মান")).toBe("$(\\mathrm{2AF})_{16}$ এর মান");
    expect(mathMd("(25.625)₁₀ = (11001.101)₂")).toBe("$(\\mathrm{25.625})_{10} = (\\mathrm{11001.101})_{2}$");
    expect(mathMd("−(2ⁿ⁻¹ − 1) থেকে")).toBe("$-(2^{n-1} - 1)$ থেকে");
    expect(mathMd("A + A'B = (A + A')(A + B)")).toBe("$A + \\overline{A}B = (A + \\overline{A})(A + B)$");
    expect(mathMd("(A + B)' = A' · B'")).toBe("$\\overline{A + B} = \\overline{A} \\cdot \\overline{B}$");
    expect(mathMd("A'B' ≠ (AB)'")).toBe("$\\overline{A}\\,\\overline{B} \\ne \\overline{AB}$");
    expect(mathMd("PQ + PQ' + P'Q")).toBe("$PQ + P\\overline{Q} + \\overline{P}Q$");
    expect(mathMd("A'BCᵢ + ABCᵢ'")).toBe("$\\overline{A}BC_{i} + AB\\overline{C_{i}}$");
    expect(mathMd("AB' + (A')'")).toBe("$A\\overline{B} + \\overline{\\overline{A}}$");
    expect(booleanTex("A^B' + (AB)'")).toBe("A \\oplus \\overline{B} + \\overline{AB}");
    expect(booleanTex("A + (")).toBe("A + (");
    expect(mathMd("S = A ⊕ B ⊕ Cᵢₙ")).toBe("$S = A \\oplus B \\oplus C_{\\text{in}}$");
    expect(mathMd("১ nm = ১০⁻⁹ মিটার")).toBe("১ nm = $\\text{১০}^{-9}$ মিটার");
    expect(mathMd("n(n−1)/2")).toBe("$n(n - 1) / 2$");
    expect(mathMd("**0 − 1** করতে")).toBe("**$0 - 1$** করতে");
    expect(mathMd("→ 0; 0 − 1 → ধার")).toBe("→ 0; $0 - 1$ → ধার");
    expect(mathMd("| সমশক্তি | A + 0 = A, A + 1 = 1 | A · 1 = A |")).toBe("| সমশক্তি | $A + 0 = A$, $A + 1 = 1$ | $A \\cdot 1 = A$ |");
    expect(mathMd("√n পর্যন্ত")).toBe("$\\sqrt{n}$ পর্যন্ত");
  });
  it("leaves words, code, ranges and characters alone", () => {
    for (const s of ["০–৯", "0-9", "TCP/IP", "RS-232", "4G + 5G", "'A' = 65", "int a = 17; a % 5", "`x = 2 + 3`", "2 + 3 * 4", "A–F", "MSB 0", "C++", "HTML + CSS", "$x^2$", "[a](color:blue)", "101 110 → 6"]) expect(mathMd(s)).toBe(s);
  });
  it("keeps a list separator out of a product", () => {
    expect(mathMd("25÷2 = 12 ভাগশেষ 1 · 12÷2 = 6")).toBe("$25 \\div 2 = 12$ ভাগশেষ 1 · $12 \\div 2 = 6$");
  });
  it("every formula in every lesson is valid TeX, and no plain power or index is left over", () => {
    const left: string[] = [];
    const walk = (v: unknown, key = "") => {
      if (typeof v === "string") {
        if (["code", "sql", "html", "css", "js", "input"].includes(key)) return;
        for (const p of mathParts(v)) {
          if ("tex" in p) katex.renderToString(p.tex, { throwOnError: true, strict: "ignore" });
          else if (/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ₀-₉]|[0-9A-Za-z)]\^/.test(p.text.replace(/\$[^$]+\$|`[^`]*`/g, "")) && !/H₂O/.test(p.text)) left.push(p.text.slice(0, 120));
        }
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    walk(CHAPTERS);
    expect(left).toEqual([]);
  }, 30_000);

  it("leaves English apostrophes alone", () => {
    for (const t of ["6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", "H₂SO₄", "৳429 / 3 months", "৳১৪৯ / মাস", "Hi! I'm Disha.", "I'll check, I've time, I'd say", "A's value"]) expect(mathMd(t)).toBe(t);
    expect(mathMd("A'B + AB'")).toContain("\\overline");
  });
});
