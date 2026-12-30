/*
 * The calculator's own reader of sums: "2 + 3 × (4 − 1)²", "sin 30", "200 + 10%", "5!", "2π". Pure; no eval.
 * It answers and also shows its work, one operation at a time, in the order a teacher would.
 */
export type Angle = "deg" | "rad";
export type CalcOptions = { angle?: Angle; ans?: number };
export class CalcError extends Error {
  constructor(public code: "empty" | "read" | "zero" | "domain" | "big") {
    super(code);
  }
}

type Node =
  | { t: "n"; v: number; name?: string }
  | { t: "neg"; a: Node }
  | { t: "op"; o: "+" | "-" | "*" | "/" | "^" | "mod" | "P" | "C"; a: Node; b: Node }
  /** 10% : a tenth; after + or −, a tenth of what stands before it, as on every pocket calculator. */
  | { t: "pct"; a: Node }
  | { t: "fact"; a: Node }
  | { t: "f"; f: string; a: Node };

const FNS = ["asin", "acos", "atan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "sqrt", "cbrt", "log", "ln", "exp", "abs", "round", "floor", "ceil"] as const;
const NAMES: Record<string, number> = { pi: Math.PI, "π": Math.PI, e: Math.E };
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

/** Bangla digits, ×, ÷, commas and the rest in one spelling. */
export const plainSum = (s: string) =>
  s
    .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (x) => `^(${[...x].map((c) => SUP[c]).join("")})`)
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/[×✕✖∙·]/g, "*")
    .replace(/(\d|\))\s*[xX]\s*(?=[\d(√])/g, "$1*")
    .replace(/[÷∕]/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/[[{]/g, "(")
    .replace(/[\]}]/g, ")")
    .replace(/[=৳?？।]+\s*$/g, "")
    .replace(/৳/g, " ");

type Tok = { k: "num" | "op" | "(" | ")" | "fn" | "name" | "!" | "%"; v: string };
function tokens(src: string): Tok[] {
  const out: Tok[] = [];
  let s = plainSum(src).trim();
  while (s) {
    let m: RegExpExecArray | null;
    if ((m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+(?![\d.]*[a-z]))?/.exec(s))) out.push({ k: "num", v: m[0] });
    else if ((m = /^\*\*/.exec(s))) out.push({ k: "op", v: "^" });
    else if ((m = /^[+\-*/^]/.exec(s))) out.push({ k: "op", v: m[0] });
    else if ((m = /^[()!%]/.exec(s))) out.push({ k: m[0] as "(", v: m[0] });
    else if ((m = /^√/.exec(s))) out.push({ k: "fn", v: "sqrt" });
    else if ((m = /^∛/.exec(s))) out.push({ k: "fn", v: "cbrt" });
    else if ((m = /^(?:mod)\b/i.exec(s))) out.push({ k: "op", v: "mod" });
    else if ((m = /^(?:P|C)(?=\s*[\d(])/.exec(s))) out.push({ k: "op", v: m[0] });
    else if ((m = new RegExp(`^(?:${FNS.join("|")})(?![a-z])`, "i").exec(s))) out.push({ k: "fn", v: m[0].toLowerCase() });
    else if ((m = /^(?:ans|pi|π|e)(?![a-z])/i.exec(s))) out.push({ k: "name", v: m[0].toLowerCase() });
    else throw new CalcError("read");
    s = s.slice(m[0].length).trimStart();
  }
  return out;
}

const num = (v: number, name?: string): Node => ({ t: "n", v, name });

function parse(src: string, ans: number): Node {
  const t = tokens(src);
  if (!t.length) throw new CalcError("empty");
  let i = 0;
  let deep = 0;
  const is = (k: Tok["k"], v?: string) => t[i]?.k === k && (v === undefined || t[i].v === v);
  const sum = (): Node => {
    let a = product();
    while (is("op", "+") || is("op", "-")) {
      const o = t[i++].v as "+";
      a = { t: "op", o, a, b: product() };
    }
    return a;
  };
  const product = (): Node => {
    let a = unary();
    for (;;) {
      if (t[i]?.k === "op" && ["*", "/", "mod", "P", "C"].includes(t[i].v)) {
        const o = t[i++].v as "*";
        a = { t: "op", o, a, b: unary() };
        // 2π, 3(4+1), (2)(3): multiplied without saying so.
      } else if (is("(") || is("fn") || is("name")) a = { t: "op", o: "*", a, b: power() };
      else return a;
    }
  };
  const unary = (): Node => {
    if (++deep > 200) throw new CalcError("read");
    if (is("op", "-")) return i++, { t: "neg", a: unary() };
    if (is("op", "+")) return i++, unary();
    return power();
  };
  const power = (): Node => {
    const a = post();
    if (is("op", "^")) return i++, { t: "op", o: "^", a, b: unary() };
    return a;
  };
  const post = (): Node => {
    let a = atom();
    for (;;) {
      if (is("!")) { i++; a = { t: "fact", a }; }
      else if (is("%")) { i++; a = { t: "pct", a }; }
      else return a;
    }
  };
  const atom = (): Node => {
    if (++deep > 400) throw new CalcError("read");
    const x = t[i++];
    if (!x) throw new CalcError("read");
    if (x.k === "num") return num(Number(x.v));
    if (x.k === "name") return x.v === "ans" ? num(ans) : num(NAMES[x.v], x.v === "e" ? "e" : "π");
    // "sin 30" needs no brackets; "sin 30 + 1" is (sin 30) + 1.
    if (x.k === "fn") return { t: "f", f: x.v, a: is("(") ? atom() : is("op", "-") ? unary() : power() };
    if (x.k === "(") {
      const a = sum();
      // A bracket left open at the end is closed.
      if (is(")")) i++;
      else if (i < t.length) throw new CalcError("read");
      return a;
    }
    throw new CalcError("read");
  };
  const a = sum();
  if (i < t.length) throw new CalcError("read");
  return a;
}

/** 0.1 + 0.2 is 0.3: what a double can't say exactly is rounded away at the 14th digit. */
export const tidy = (v: number): number => {
  if (!Number.isFinite(v)) throw new CalcError("big");
  if (v === 0) return 0;
  const r = Number(v.toPrecision(14));
  return Math.abs(r) < 1e-300 ? 0 : r;
};

const whole = (v: number, most: number) => {
  if (!Number.isInteger(v) || v < 0) throw new CalcError("domain");
  if (v > most) throw new CalcError("big");
  return v;
};
const factorial = (n: number) => {
  let r = 1;
  for (let k = 2; k <= whole(n, 170); k++) r *= k;
  return r;
};
const picks = (n: number, r: number, order: boolean) => {
  whole(n, 1e6);
  whole(r, 1e6);
  if (r > n) return 0;
  const k = order ? r : Math.min(r, n - r);
  let v = 1;
  for (let j = 0; j < k && Number.isFinite(v); j++) v = order ? v * (n - j) : (v * (n - j)) / (j + 1);
  return order ? v : Math.round(v) === tidy(v) || v < 1e15 ? Math.round(v) : v;
};

function fn(f: string, x: number, angle: Angle): number {
  const r = angle === "deg" ? (x * Math.PI) / 180 : x;
  const back = (v: number) => (angle === "deg" ? (v * 180) / Math.PI : v);
  const clean = (v: number) => (Math.abs(v) < 1e-15 ? 0 : v);
  switch (f) {
    case "sin": return clean(Math.sin(r));
    case "cos": return clean(Math.cos(r));
    case "tan":
      if (Math.abs(Math.cos(r)) < 1e-15) throw new CalcError("domain");
      return clean(Math.tan(r));
    case "asin": case "acos":
      if (Math.abs(x) > 1) throw new CalcError("domain");
      return back(f === "asin" ? Math.asin(x) : Math.acos(x));
    case "atan": return back(Math.atan(x));
    case "sinh": return Math.sinh(x);
    case "cosh": return Math.cosh(x);
    case "tanh": return Math.tanh(x);
    case "sqrt":
      if (x < 0) throw new CalcError("domain");
      return Math.sqrt(x);
    case "cbrt": return Math.cbrt(x);
    case "log": case "ln":
      if (x <= 0) throw new CalcError("domain");
      return f === "log" ? Math.log10(x) : Math.log(x);
    case "exp": return Math.exp(x);
    case "abs": return Math.abs(x);
    case "round": return Math.round(x);
    case "floor": return Math.floor(x);
    default: return Math.ceil(x);
  }
}

function apply(o: string, a: number, b: number): number {
  switch (o) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/":
      if (b === 0) throw new CalcError("zero");
      return a / b;
    case "mod":
      if (b === 0) throw new CalcError("zero");
      return a - b * Math.floor(a / b);
    case "^":
      if (a === 0 && b < 0) throw new CalcError("zero");
      if (a < 0 && !Number.isInteger(b)) throw new CalcError("domain");
      return a ** b;
    default: return picks(a, b, o === "P");
  }
}

/** One operation done: the leftmost one that has only numbers. Null when nothing is left to do. */
function step(n: Node, angle: Angle): Node | null {
  if (n.t === "n") return null;
  if (n.t === "op") {
    const a = step(n.a, angle);
    if (a) return { ...n, a };
    const x = n.a as Extract<Node, { t: "n" }>;
    // 200 + 10%
    if ((n.o === "+" || n.o === "-") && n.b.t === "pct") {
      const p = step(n.b.a, angle);
      if (p) return { ...n, b: { t: "pct", a: p } };
      return { ...n, b: num(tidy((x.v * (n.b.a as typeof x).v) / 100)) };
    }
    const b = step(n.b, angle);
    if (b) return { ...n, b };
    return num(tidy(apply(n.o, x.v, (n.b as typeof x).v)));
  }
  const a = step(n.a, angle);
  if (a) return { ...n, a } as Node;
  const v = (n.a as Extract<Node, { t: "n" }>).v;
  if (n.t === "neg") return num(-v);
  if (n.t === "pct") return num(tidy(v / 100));
  if (n.t === "fact") return num(tidy(factorial(v)));
  return num(tidy(fn(n.f, v, angle)));
}

const RANK: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, mod: 2, P: 2, C: 2, "^": 4 };
const SIGN: Record<string, string> = { "+": " + ", "-": " − ", "*": " × ", "/": " ÷ ", mod: " mod ", P: "P", C: "C", "^": "^" };
const rank = (n: Node): number => (n.t === "op" ? RANK[n.o] : n.t === "neg" || (n.t === "n" && n.v < 0) ? 3 : 5);
function write(n: Node, show: (v: number) => string): string {
  const in_ = (x: Node, need: number) => (rank(x) < need ? `(${write(x, show)})` : write(x, show));
  switch (n.t) {
    case "n": return n.name ?? show(n.v).replace(/^-/, "−");
    case "neg": return `−${in_(n.a, 4)}`;
    case "pct": return `${in_(n.a, 5)}%`;
    case "fact": return `${in_(n.a, 5)}!`;
    case "f": return n.f === "sqrt" || n.f === "cbrt" ? `${n.f === "sqrt" ? "√" : "∛"}${rank(n.a) < 5 || n.a.t !== "n" ? `(${write(n.a, show)})` : write(n.a, show)}` : `${n.f}(${write(n.a, show)})`;
    default: {
      const r = RANK[n.o];
      return `${in_(n.a, n.o === "^" ? 5 : r)}${SIGN[n.o]}${in_(n.b, n.o === "^" ? 4 : r + 1)}`;
    }
  }
}

export type Worked = { value: number; /** The sum as it was understood, then after each operation; the last one is the answer. */ steps: string[] };

/** Reads, works out and shows the way. `show` writes one number (Bangla digits, commas). Throws CalcError. */
export function calc(src: string, how: CalcOptions = {}, show: (v: number) => string = String): Worked {
  const angle = how.angle ?? "deg";
  if (src.length > 500) throw new CalcError("read");
  let n: Node = parse(src, how.ans ?? 0);
  const steps = [write(n, show)];
  for (let k = 0; k < 400; k++) {
    const next = step(n, angle);
    if (!next) break;
    n = next;
    const line = write(n, show);
    if (line !== steps[steps.length - 1]) steps.push(line);
  }
  const value = tidy((n as Extract<Node, { t: "n" }>).v);
  return { value, steps };
}
