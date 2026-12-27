import { expect, it } from "vitest";

import { plainTex } from "./plain-tex";

it("reads a formula as plain text", () => {
  expect(plainTex("2 \\times 16^{2} + 1 \\times 2^{-1}")).toBe("2 × 16² + 1 × 2⁻¹");
  expect(plainTex("(\\mathrm{2AF})_{16}")).toBe("(2AF)₁₆");
  expect(plainTex("\\overline{A + B} = \\overline{A} \\cdot \\overline{B}")).toBe("(A + B)' = A' · B'");
  expect(plainTex("C_{\\text{out}}")).toBe("Cₒᵤₜ");
  expect(plainTex("\\textbf{bold} \\textit{x}")).toBe("bold x");
  expect(plainTex("\\frac{a}{b + 1}")).toBe("a/(b + 1)");
  expect(plainTex("65{,}536")).toBe("65,536");
});
