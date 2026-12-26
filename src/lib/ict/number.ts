/*
 * Number systems for the HSC ICT labs (chapter 3): conversion between bases 2, 8, 10 and 16 with
 * every step written out the way the textbook shows it, binary arithmetic, and 1's / 2's complement.
 * Pure functions, no DOM — used by the Number System Lab and tested in number.test.ts.
 */

export type Base = 2 | 8 | 10 | 16;
export const BASES: Base[] = [2, 8, 10, 16];
export const BASE_NAME: Record<Base, { bn: string; en: string }> = {
  2: { bn: "বাইনারি", en: "Binary" },
  8: { bn: "অক্টাল", en: "Octal" },
  10: { bn: "ডেসিমাল", en: "Decimal" },
  16: { bn: "হেক্সাডেসিমাল", en: "Hexadecimal" },
};

const DIGITS = "0123456789ABCDEF";

/** Allowed digits of a base, and an optional fraction after one point. */
export function isValid(value: string, base: Base): boolean {
  const v = value.trim().toUpperCase();
  if (!v || v === ".") return false;
  const allowed = DIGITS.slice(0, base);
  let point = false;
  for (const ch of v) {
    if (ch === ".") {
      if (point) return false;
      point = true;
    } else if (!allowed.includes(ch)) return false;
  }
  return true;
}

/** `detail` is in the course's plain maths notation (typeset by lib/ict/tex.ts). */
export type Step = { text: string; detail?: string };

const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** 2 → ², -1 → ⁻¹ */
export const sup = (n: number) => String(n).replace(/\d/g, (d) => SUPS[Number(d)]).replace("-", "⁻");

export type Conversion = { result: string; steps: Step[]; decimal: number };

const FRACTION_DIGITS = 6;

/** Value of a number in any base as a JS number (fraction included). */
export function toDecimal(value: string, base: Base): { decimal: number; steps: Step[] } {
  const v = value.trim().toUpperCase();
  const [int, frac = ""] = v.split(".");
  const terms: string[] = [];
  const values: number[] = [];
  let decimal = 0;
  const n = int.length;
  for (let i = 0; i < n; i++) {
    const d = DIGITS.indexOf(int[i]);
    const p = n - 1 - i;
    terms.push(`${d}×${base}${sup(p)}`);
    values.push(d * base ** p);
    decimal += d * base ** p;
  }
  for (let i = 0; i < frac.length; i++) {
    const d = DIGITS.indexOf(frac[i]);
    terms.push(`${d}×${base}${sup(-(i + 1))}`);
    values.push(d * base ** -(i + 1));
    decimal += d * base ** -(i + 1);
  }
  const round = (x: number) => Number(x.toFixed(FRACTION_DIGITS));
  return {
    decimal: round(decimal),
    steps:
      base === 10
        ? []
        : [
            { text: "প্রতিটি অঙ্ককে তার স্থানীয় মান (ভিত্তির ঘাত) দিয়ে গুণ করে যোগ করি", detail: terms.join(" + ") },
            { text: "গুণফলগুলো", detail: values.map(round).join(" + ") },
            { text: "যোগফল (দশমিক)", detail: `(${round(decimal)})₁₀` },
          ],
  };
}

/** A decimal number written in another base: repeated division (integer part) and multiplication (fraction). */
export function fromDecimal(decimal: number, base: Base): { result: string; steps: Step[] } {
  let int = Math.floor(decimal);
  let frac = Number((decimal - int).toFixed(FRACTION_DIGITS));
  const steps: Step[] = [];
  if (base === 10) return { result: String(decimal), steps };
  const rems: string[] = [];
  if (int === 0) rems.push("0");
  while (int > 0) {
    const q = Math.floor(int / base);
    const r = int % base;
    steps.push({ text: `${int} ÷ ${base} = ${q}, ভাগশেষ ${r}${r > 9 ? ` (${DIGITS[r]})` : ""}` });
    rems.push(DIGITS[r]);
    int = q;
  }
  const intPart = rems.reverse().join("");
  if (steps.length) steps.push({ text: "ভাগশেষগুলো নিচ থেকে উপরে পড়ি", detail: intPart });
  let fracPart = "";
  for (let i = 0; i < FRACTION_DIGITS && frac > 0; i++) {
    const x = Number((frac * base).toFixed(FRACTION_DIGITS));
    const d = Math.floor(x);
    steps.push({ text: `${frac} × ${base} = ${x} → পূর্ণ অংশ ${DIGITS[d]}` });
    fracPart += DIGITS[d];
    frac = Number((x - d).toFixed(FRACTION_DIGITS));
  }
  if (fracPart) steps.push({ text: "ভগ্নাংশের অঙ্কগুলো উপর থেকে নিচে পড়ি", detail: `.${fracPart}` });
  return { result: fracPart ? `${intPart}.${fracPart}` : intPart, steps };
}

/** Binary ↔ octal / hex by grouping bits (3 or 4 at a time), as the textbook does. */
export function groupConvert(binary: string, to: 8 | 16): { result: string; steps: Step[] } {
  const size = to === 8 ? 3 : 4;
  const [int, frac = ""] = binary.split(".");
  const padL = int.padStart(Math.ceil(int.length / size) * size, "0");
  const padR = frac ? frac.padEnd(Math.ceil(frac.length / size) * size, "0") : "";
  const chunk = (s: string) => s.match(new RegExp(`.{${size}}`, "g")) ?? [];
  const gi = chunk(padL);
  const gf = chunk(padR);
  const map = (g: string) => DIGITS[parseInt(g, 2)];
  const result = gi.map(map).join("").replace(/^0+(?=.)/, "") + (gf.length ? `.${gf.map(map).join("")}` : "");
  return {
    result,
    steps: [
      { text: `ডান দিক থেকে ${size}টি করে বিটের দল বানাই (দরকারে বাঁয়ে শূন্য বসাই)`, detail: gi.join(" ") + (gf.length ? ` . ${gf.join(" ")}` : "") },
      { text: "প্রতিটি দলের মান লিখি", detail: gi.map((g) => `${g}→${map(g)}`).join(", ") + (gf.length ? ` . ${gf.map((g) => `${g}→${map(g)}`).join(", ")}` : "") },
    ],
  };
}

/** Converts between any two bases, with the steps a student would write. */
export function convert(value: string, from: Base, to: Base): Conversion {
  const v = value.trim().toUpperCase();
  if (!isValid(v, from)) throw new Error("invalid");
  const { decimal, steps: s1 } = toDecimal(v, from);
  if (from === to) return { result: v, steps: [], decimal };
  if (from === 2 && (to === 8 || to === 16)) {
    const g = groupConvert(v, to);
    return { result: g.result, steps: g.steps, decimal };
  }
  if ((from === 8 || from === 16) && to === 2) {
    const size = from === 8 ? 3 : 4;
    const bits = (ch: string) => (ch === "." ? "." : DIGITS.indexOf(ch).toString(2).padStart(size, "0"));
    const raw = [...v].map(bits).join("");
    const result = raw.replace(/^0+(?=[01])/, "").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    return {
      result,
      steps: [
        { text: `প্রতিটি অঙ্ককে ${size} বিটের বাইনারিতে লিখি`, detail: [...v].map((c) => (c === "." ? "." : `${c}→${bits(c)}`)).join(", ") },
        { text: "পাশাপাশি বসাই (সামনের শূন্য বাদ)", detail: result },
      ],
      decimal,
    };
  }
  const { result, steps: s2 } = fromDecimal(decimal, to);
  return { result, steps: [...s1, ...s2], decimal };
}

/** Adds two binary integers bit by bit, keeping every carry. */
export function binaryAdd(a: string, b: string): { result: string; carries: string } {
  const n = Math.max(a.length, b.length);
  const x = a.padStart(n, "0");
  const y = b.padStart(n, "0");
  let carry = 0;
  let out = "";
  let carries = "";
  for (let i = n - 1; i >= 0; i--) {
    const s = Number(x[i]) + Number(y[i]) + carry;
    out = String(s % 2) + out;
    carries = String(carry) + carries;
    carry = s > 1 ? 1 : 0;
  }
  if (carry) out = "1" + out;
  return { result: out, carries: (carry ? "1" : "") + carries };
}

/** 1's and 2's complement of a binary integer in a fixed number of bits. */
export function complements(binary: string, bits = 8): { padded: string; ones: string; twos: string } {
  const padded = binary.padStart(bits, "0").slice(-bits);
  const ones = [...padded].map((c) => (c === "0" ? "1" : "0")).join("");
  const twos = binaryAdd(ones, "1").result.slice(-bits);
  return { padded, ones, twos };
}

/** A signed integer in 2's complement (−2^(bits−1) … 2^(bits−1) − 1). */
export function signedBinary(n: number, bits = 8): string {
  const min = -(2 ** (bits - 1));
  const max = 2 ** (bits - 1) - 1;
  if (n < min || n > max) throw new Error("range");
  return n >= 0 ? n.toString(2).padStart(bits, "0") : complements(Math.abs(n).toString(2), bits).twos;
}

/** Subtraction by adding the 2's complement (how the CPU does it). */
export function binarySubtract(a: string, b: string, bits = 8): { result: string; negative: boolean; steps: Step[] } {
  const A = a.padStart(bits, "0");
  const { twos } = complements(b, bits);
  const sum = binaryAdd(A, twos).result;
  const overflow = sum.length > bits;
  const r = sum.slice(-bits);
  const negative = !overflow && parseInt(a, 2) < parseInt(b, 2);
  return {
    result: r,
    negative,
    steps: [
      { text: `${b}-এর 2's complement (${bits} বিট)`, detail: twos },
      { text: `${A} + ${twos}`, detail: sum },
      overflow
        ? { text: "শেষের ক্যারি (carry) বাদ দিই — ফলাফল ধনাত্মক", detail: r }
        : { text: "ক্যারি নেই — ফলাফল ঋণাত্মক, তাই এটি 2's complement রূপে আছে", detail: r },
    ],
  };
}

/** Character codes for the encoding demo (ASCII is a subset of Unicode; BCD per decimal digit). */
export function encodeText(text: string) {
  return [...text].slice(0, 24).map((ch) => {
    const cp = ch.codePointAt(0)!;
    return { ch, code: cp, binary: cp.toString(2).padStart(cp > 255 ? 16 : 8, "0"), hex: cp.toString(16).toUpperCase().padStart(cp > 255 ? 4 : 2, "0"), ascii: cp < 128 };
  });
}

export function bcd(decimal: string): string {
  return [...decimal.replace(/\D/g, "")].map((d) => Number(d).toString(2).padStart(4, "0")).join(" ");
}

/** Value of a bit pattern read as a signed (2's complement) number. */
export const signedValue = (bits: string) => (bits[0] === "1" ? parseInt(bits, 2) - 2 ** bits.length : parseInt(bits, 2));

export type AddColumn = { a: number; b: number; carry: number; sum: number; bit: number; out: number };
/** Binary addition column by column from the right, in a fixed width; the last `out` is the carry that falls off. */
export function addColumns(a: string, b: string): AddColumn[] {
  const n = Math.max(a.length, b.length);
  const x = a.padStart(n, "0");
  const y = b.padStart(n, "0");
  let carry = 0;
  return Array.from({ length: n }, (_, k) => {
    const p = Number(x[n - 1 - k]);
    const q = Number(y[n - 1 - k]);
    const sum = p + q + carry;
    const col = { a: p, b: q, carry, sum, bit: sum % 2, out: sum > 1 ? 1 : 0 };
    carry = col.out;
    return col;
  });
}

/** The bytes a character takes in UTF-8, in binary. */
export const utf8Bits = (ch: string) => [...new TextEncoder().encode(ch)].map((x) => x.toString(2).padStart(8, "0"));
