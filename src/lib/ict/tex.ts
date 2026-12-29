/*
 * Course maths. Lessons are written in plain notation — (2AF)₁₆, 2×16², 2ⁿ⁻¹, A'B + AB' — and every formula in
 * them is found here and typeset with KaTeX (components/content/math.tsx), in new lessons too, without anyone
 * writing TeX by hand. `$…$` still works for anything the plain notation can't say. Pure: tested in tex.test.ts.
 *
 * Only a stretch that reads as an expression from start to end becomes maths; words, code, ranges (০–৯) and quoted
 * characters ('A') stay as they are.
 */

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ⁿ": "n" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ᵢ": "i", "ₙ": "n", "ₒ": "o", "ᵤ": "u", "ₜ": "t", "₊": "+", "₋": "-" };
const SUPS = Object.keys(SUP).join("");
const SUBS = Object.keys(SUB).join("");
const map = (s: string, m: Record<string, string>) => [...s].map((c) => m[c]).join("");

export type MathPart = { text: string } | { tex: string; plain: string };

type Hit = { end: number; tex: string; /** Has a sign only maths uses (², ×, ⊕, ′ …). */ strong: boolean; ops: number; letters: boolean };

const RE = {
  based: new RegExp(`\\(([0-9A-F]*(?:[ .][0-9A-F]+)*)\\)([${SUBS}]+)`, "y"),
  bits: /[01]+(?: [01]{3,})+(?![\d.])/y,
  num: /(?:\d+(?:,\d+)*(?:\.\d+)?|\.\d+)/y,
  bn: /[০-৯]+(?:,[০-৯]+)*(?:\.[০-৯]+)?/y,
  vars: /(?<![A-Za-z])(?:[A-EX-Z]{2,4}|PQR?S?|QR|PR)(?![A-Za-z])/y,
  letter: /(?<![A-Za-z])[A-Za-z](?![A-Za-z])|π/y,
  sup: new RegExp(`[${SUPS}]+`, "y"),
  sub: new RegExp(`[${SUBS}]+`, "y"),
  caret: /\^(?:\{([^{}]+)\}|([-−]?\d+|[a-z](?![A-Za-z])))/y,
  op: /( {0,2})(=|\+|−|-|×|÷|·|⊕|\/|≤|≥|≠)( {0,2})/y,
};
const at = (re: RegExp, s: string, i: number) => {
  re.lastIndex = i;
  return re.exec(s);
};
const OPS: Record<string, string> = { "=": "=", "+": "+", "−": "-", "-": "-", "×": "\\times", "÷": "\\div", "·": "\\cdot", "⊕": "\\oplus", "/": "/", "≤": "\\le", "≥": "\\ge", "≠": "\\ne" };
const STRONG_OP = new Set(["×", "÷", "⊕", "≤", "≥", "≠"]);

const bnText = (s: string) => `\\text{${s}}`;

/** One operand: a number, a variable, a bracket or a based number, with its powers, indexes and primes. */
function factor(s: string, i: number): Hit | null {
  let tex: string;
  let end: number;
  let strong = false;
  let letters = false;
  let ops = 0;
  let m = at(RE.based, s, i);
  if (m && m[1]) return { end: i + m[0].length, tex: `(\\mathrm{${m[1].replace(/ /g, "\\,")}})_{${map(m[2], SUB)}}`, strong: true, ops: 0, letters: false };
  const c = s[i];
  if (c === "(") {
    const inner = expr(s, i + 1);
    if (!inner || s[inner.end] !== ")") return null;
    tex = `(${inner.tex})`;
    end = inner.end + 1;
    ({ strong, letters, ops } = inner);
  } else if (c === "√") {
    const f = factor(s, i + 1);
    if (!f) return null;
    return { ...f, tex: `\\sqrt{${f.tex}}`, strong: true };
  } else if ((m = at(RE.bits, s, i))) {
    tex = m[0].replace(/ /g, "\\,");
    end = i + m[0].length;
  } else if ((m = at(RE.num, s, i))) {
    tex = m[0].replace(/,/g, "{,}");
    end = i + m[0].length;
  } else if ((m = at(RE.bn, s, i))) {
    tex = bnText(m[0]);
    end = i + m[0].length;
  } else if ((m = at(RE.vars, s, i)) || (m = at(RE.letter, s, i))) {
    tex = m[0] === "π" ? "\\pi" : m[0];
    end = i + m[0].length;
    letters = true;
  } else return null;
  for (;;) {
    if ((m = at(RE.sup, s, end))) {
      tex += `^{${map(m[0], SUP)}}`;
      strong = true;
    } else if ((m = at(RE.sub, s, end))) {
      const t = map(m[0], SUB);
      tex += /^[a-z]{2,}$/.test(t) ? `_{\\text{${t}}}` : `_{${t}}`;
      strong = true;
    } else if ((m = at(RE.caret, s, end))) {
      tex += `^{${(m[1] ?? m[2]).replace("−", "-")}}`;
      strong = true;
    } else if (letters && s[end] === "'" && !/^'(m|ll|ve|re|d|s|t)(?![A-Za-z])/.test(s.slice(end, end + 4))) {
      // (I'm, A's: an apostrophe, not a complement.)
      // A complement is written as in the textbook and the exam: a bar over the letter or the whole bracket.
      m = /'+/y.exec(s.slice(end));
      // Only the last letter, with its index: ABCᵢ' is AB and the complement of Cᵢ.
      const run = /^([A-Z]+)[A-Z](?:_\{[^{}]*\})?$/.exec(tex)?.[1].length ?? 0;
      let base = tex.slice(run);
      if (c === "(" && base.startsWith("(") && base.endsWith(")")) base = base.slice(1, -1);
      for (let n = 0; n < m![0].length; n++) base = `\\overline{${base}}`;
      tex = tex.slice(0, run) + base;
      strong = true;
    } else break;
    end += m![0].length;
  }
  return { end, tex, strong, ops, letters };
}

/** Factors side by side: 2n, AB', (A+B)(A+C). */
function term(s: string, i: number): Hit | null {
  const first = factor(s, i);
  if (!first) return null;
  let h = first;
  for (;;) {
    const next = s[h.end];
    if (!next || !/[A-Za-zπ(√]/.test(next)) return h;
    // 4G, 3D and 2F are names or hex digits, not 4 × G.
    if (/[A-Z]/.test(next) && /\d/.test(s[h.end - 1])) return h;
    const f = factor(s, h.end);
    if (!f || (!h.letters && !f.letters)) return h;
    h = { end: f.end, tex: h.tex + (/\\pi$/.test(h.tex) ? " " : h.tex.endsWith("}") && f.tex.startsWith("\\overline") ? "\\," : "") + f.tex, /* a gap, or A'B' looks like (AB)' */ strong: h.strong || f.strong, ops: h.ops + f.ops, letters: true };
  }
}

function expr(s: string, i: number): Hit | null {
  let sign = "";
  let j = i;
  if (/[-−+]/.test(s[j] ?? "") && /[\d০-৯(A-Za-z]/.test(s[j + 1] ?? "")) {
    sign = s[j] === "+" ? "+" : "-";
    j++;
  }
  const first = term(s, j);
  if (!first) return null;
  let h: Hit = { ...first, tex: sign + first.tex };
  for (;;) {
    const m = at(RE.op, s, h.end);
    if (!m) return h;
    // A plain hyphen or slash is maths only between spaces or inside brackets' sums (n(n-1)/2), never 0-9 or TCP/IP.
    const [, before, op, after] = m;
    if (op === "-" && !(before && after) && !h.letters) return h;
    if (op === "/" && !(before && after) && s[h.end - 1] !== ")") return h;
    // "a · b" also separates items in a list: it is a product only when letters are multiplied.
    let k = h.end + m[0].length;
    let neg = "";
    if (/[-−]/.test(s[k] ?? "") && /[\d০-৯(A-Za-z]/.test(s[k + 1] ?? "")) {
      neg = "-";
      k++;
    }
    const t = term(s, k);
    if (!t || !clean(s, t.end)) return h;
    if (op === "·" && !(h.letters && t.letters) && !(/(^|[^\d])[01]$/.test(s.slice(0, h.end)) && t.letters) && !(h.letters && /^[01]$/.test(s.slice(k, t.end)))) return h;
    h = { end: t.end, tex: `${h.tex} ${OPS[op]} ${neg}${t.tex}`, strong: h.strong || t.strong || STRONG_OP.has(op), ops: h.ops + t.ops + 1, letters: h.letters || t.letters };
  }
}

/** The expression may stop here: not in the middle of a word or a longer number. */
const clean = (s: string, end: number) => !/[A-Za-z0-9_০-৯]/.test(s[end] ?? "") && !/^['’][A-Za-z]/.test(s.slice(end));

/** Splits plain text into words and formulas. */
export function mathParts(text: string): MathPart[] {
  // Anything already typeset, code, quoted characters and chemical formulas (CO₂, C₆H₁₂O₆) are left alone.
  const keep = /\$\$[^$]+\$\$|\$[^$\n]+\$|```[\s\S]*?```|`[^`\n]*`|\]\([^)\s]*\)|(?<![A-Za-z)'])'[^'\n]'|U\+[0-9A-F]{4,6}|(?=[A-Za-z₀-₉]*[HO])(?=[A-Za-z]*[₀-₉])(?:(?:Na|Ca|Mg|Cl|Fe|Al|Cu|Zn|[CHONSPK])[₀-₉]*){2,}(?![A-Za-z'])|[HO]₂(?![A-Za-z'])/y;
  const out: MathPart[] = [];
  let buf = "";
  const say = () => {
    if (buf) out.push({ text: buf });
    buf = "";
  };
  let i = 0;
  while (i < text.length) {
    const k = at(keep, text, i);
    if (k) {
      buf += k[0];
      i += k[0].length;
      continue;
    }
    const prev = text[i - 1] ?? "";
    // (After ৳ it is a price: ৳429/3 months.)
    if (!/[A-Za-z0-9০-৯_.#&@%"/$৳\\-]/.test(prev) && /[\d০-৯A-Za-zπ(√.−+-]/.test(text[i])) {
      const h = expr(text, i);
      if (h && clean(text, h.end)) {
        const plain = text.slice(i, h.end);
        if (isMaths(text, i, h)) {
          say();
          out.push({ tex: upright(h.tex), plain });
        } else buf += plain; // the whole stretch, so half of it isn't typeset later
        i = h.end;
        continue;
      }
    }
    // Skip whole words, so a formula never starts inside one.
    const w = /[A-Za-z]+|[0-9০-৯][0-9০-৯,.]*/y;
    const word = at(w, text, i);
    const step = word ? word[0].length : 1;
    buf += text.slice(i, i + step);
    i += step;
  }
  say();
  return out;
}

function isMaths(s: string, start: number, h: Hit): boolean {
  if (h.strong) return true;
  if (!h.ops) return false;
  // Weak signs (= + −) alone: maths, unless the line is code.
  const before = s.slice(0, start).replace(/(\*\*|;)?\s*$/, "").slice(-1);
  const after = s.slice(h.end).replace(/^\s*(\*\*)?/, "").slice(0, 1);
  const around = before + after;
  return !/[;{}<>*%"&\\]/.test(around) && !/\b(int|char|float|double|for|if|while|printf)\b/.test(s);
}

/** A hex digit's value (A = 10) or a character's code (a = 97) names a symbol, not a variable: upright. */
function upright(tex: string): string {
  const m = /^([A-Za-z]) = (\d+)$/.exec(tex) ?? /^(\d+) = ([A-F])$/.exec(tex);
  if (!m) return tex;
  if (/^\d/.test(tex)) return `${m[1]} = \\mathrm{${m[2]}}`;
  const n = Number(m[2]);
  const hex = m[1].charCodeAt(0) - 55 === n || (/[A-F]/.test(m[1]) && /^[01]{4}$/.test(m[2]));
  return hex || m[1].charCodeAt(0) === n ? `\\mathrm{${m[1]}} = ${m[2]}` : tex;
}

/** Markdown (or any text shown through MathText) with its formulas wrapped in `$…$`. */
export function mathMd(text: string): string {
  return mathParts(text)
    .map((p) => ("tex" in p ? `$${p.tex}$` : p.text))
    .join("");
}

/** TeX for a number in a base: (2AF)₁₆. */
export const basedTex = (value: string, base: number) => `(\\mathrm{${value}})_{${base}}`;
/** TeX for a Boolean expression as typed in the labs (^ is XOR there, * and . are AND). */
export const booleanTex = (e: string) => {
  const plain = e.replace(/[’]/g, "'").replace(/\^/g, "⊕").replace(/[.*]/g, "·").replace(/\s*([+⊕·=])\s*/g, " $1 ").trim();
  const h = expr(plain, 0);
  return h && h.end === plain.length ? h.tex : looseBoolean(e);
};
/** Half-typed input that isn't an expression yet. */
const looseBoolean = (e: string) => e.replace(/[’]/g, "'").replace(/\^|⊕/g, " \\oplus ").replace(/[·.*]/g, " \\cdot ");
