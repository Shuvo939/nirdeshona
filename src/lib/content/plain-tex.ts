const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "+": "⁺", n: "ⁿ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "-": "₋", "+": "₊", i: "ᵢ", n: "ₙ", o: "ₒ", u: "ᵤ", t: "ₜ" };
const small = (s: string, m: Record<string, string>, mark: string) => ([...s].every((c) => m[c]) ? [...s].map((c) => m[c]).join("") : `${mark}(${s})`);

const SIGNS: [RegExp, string][] = [
  [/\\times\b/g, "×"],
  [/\\div\b/g, "÷"],
  [/\\cdot\b/g, "·"],
  [/\\oplus\b/g, "⊕"],
  [/\\odot\b/g, "⊙"],
  [/\\leq?\b/g, "≤"],
  [/\\geq?\b/g, "≥"],
  [/\\neq?\b/g, "≠"],
  [/\\pm\b/g, "±"],
  [/\\pi\b/g, "π"],
  [/\\theta\b/g, "θ"],
  [/\\(Sigma|sum)\b/g, "Σ"],
  [/\\infty\b/g, "∞"],
  [/\\(rightarrow|to|Rightarrow)\b/g, "→"],
];

const wrap = (x: string) => (/\W/.test(x) ? `(${x})` : x);

/** A formula as readable plain text, shown until KaTeX has loaded (and to readers without JavaScript). */
export function plainTex(tex: string): string {
  let s = tex;
  for (const [re, to] of SIGNS) s = s.replace(re, to);
  // Innermost groups first, so nested ones open up from the inside.
  for (let i = 0; i < 6; i++) {
    const next = s
      .replace(/\\(?:text|textbf|textit|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, "$1")
      .replace(/\\overline\{([^{}]*)\}/g, (_, x: string) => (x.length > 1 ? `(${x})'` : `${x}'`))
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string, b: string) => `${wrap(a)}/${wrap(b)}`)
      .replace(/\\sqrt\{([^{}]*)\}/g, (_, x: string) => (x.length > 1 ? `√(${x})` : `√${x}`))
      .replace(/\^\{([^{}]*)\}/g, (_, x: string) => small(x.replace(/\\,/g, "").trim(), SUP, "^"))
      .replace(/_\{([^{}]*)\}/g, (_, x: string) => small(x, SUB, "_"))
      .replace(/\^(\w)/g, (_, x: string) => small(x, SUP, "^"))
      .replace(/_(\w)/g, (_, x: string) => small(x, SUB, "_"));
    if (next === s) break;
    s = next;
  }
  return s
    .replace(/\\(?:left|right|displaystyle|hline|quad|qquad)\b/g, " ")
    .replace(/\\(?:begin|end)\{\w+\}(?:\{[^{}]*\})?/g, " ")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\{,\}/g, ",")
    .replace(/\\\\|&/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
