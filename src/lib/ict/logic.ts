/*
 * Digital logic for the HSC ICT labs (chapter 3): the seven gates, a circuit of gates wired
 * together (evaluated in order, loops refused), truth tables, Boolean expressions and their
 * simplest sum-of-products (Quine–McCluskey, up to 5 inputs). Pure — tested in logic.test.ts.
 */

export type GateKind = "AND" | "OR" | "NOT" | "NAND" | "NOR" | "XOR" | "XNOR";
export const GATES: GateKind[] = ["AND", "OR", "NOT", "NAND", "NOR", "XOR", "XNOR"];

export const GATE_INFO: Record<GateKind, { bn: string; expr: string; rule: string }> = {
  AND: { bn: "অ্যান্ড গেট", expr: "Y = A·B", rule: "সব ইনপুট ১ হলে আউটপুট ১" },
  OR: { bn: "অর গেট", expr: "Y = A+B", rule: "যেকোনো একটি ইনপুট ১ হলে আউটপুট ১" },
  NOT: { bn: "নট গেট", expr: "Y = A'", rule: "ইনপুটের উল্টো আউটপুট" },
  NAND: { bn: "ন্যান্ড গেট", expr: "Y = (A·B)'", rule: "AND-এর উল্টো: সব ইনপুট ১ হলেই কেবল আউটপুট ০ (সর্বজনীন গেট)" },
  NOR: { bn: "নর গেট", expr: "Y = (A+B)'", rule: "OR-এর উল্টো: সব ইনপুট ০ হলেই কেবল আউটপুট ১ (সর্বজনীন গেট)" },
  XOR: { bn: "এক্স-অর গেট", expr: "Y = A⊕B = A'B + AB'", rule: "বিজোড় সংখ্যক ইনপুট ১ হলে আউটপুট ১" },
  XNOR: { bn: "এক্স-নর গেট", expr: "Y = (A⊕B)' = AB + A'B'", rule: "জোড় সংখ্যক ইনপুট ১ হলে (বা সব সমান হলে) আউটপুট ১" },
};

export function gate(kind: GateKind, inputs: boolean[]): boolean {
  const ones = inputs.filter(Boolean).length;
  switch (kind) {
    case "AND":
      return ones === inputs.length;
    case "OR":
      return ones > 0;
    case "NOT":
      return !inputs[0];
    case "NAND":
      return ones !== inputs.length;
    case "NOR":
      return ones === 0;
    case "XOR":
      return ones % 2 === 1;
    case "XNOR":
      return ones % 2 === 0;
  }
}

/* ---------- circuits ---------- */

export type Node =
  | { id: string; type: "in"; label: string; x: number; y: number }
  | { id: string; type: "out"; label: string; x: number; y: number }
  | { id: string; type: "gate"; gate: GateKind; x: number; y: number };
/** A wire from a node's output to input `pin` of another node. */
export type Wire = { from: string; to: string; pin: number };
export type Circuit = { nodes: Node[]; wires: Wire[] };

export const pinsOf = (n: Node) => (n.type === "in" ? 0 : n.type === "out" ? 1 : n.gate === "NOT" ? 1 : 2);

/** Can this wire be added? (target pin free, no wire into an input, no loop) */
export function canWire(c: Circuit, w: Wire): boolean {
  const to = c.nodes.find((n) => n.id === w.to);
  const from = c.nodes.find((n) => n.id === w.from);
  if (!to || !from || from.type === "out" || to.type === "in" || w.from === w.to) return false;
  if (w.pin >= pinsOf(to)) return false;
  if (c.wires.some((x) => x.to === w.to && x.pin === w.pin)) return false;
  // A loop would come back to `from` by following wires out of `to`.
  const seen = new Set<string>();
  const stack = [w.to];
  while (stack.length) {
    const id = stack.pop()!;
    if (id === w.from) return false;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const x of c.wires) if (x.from === id) stack.push(x.to);
  }
  return true;
}

/** Every node's value for the given input values; unconnected pins read 0. */
export function evaluate(c: Circuit, inputs: Record<string, boolean>): Record<string, boolean> {
  const val: Record<string, boolean> = {};
  const byId = new Map(c.nodes.map((n) => [n.id, n]));
  const visiting = new Set<string>();
  const get = (id: string): boolean => {
    if (id in val) return val[id];
    const n = byId.get(id);
    if (!n || visiting.has(id)) return false;
    visiting.add(id);
    let v: boolean;
    if (n.type === "in") v = !!inputs[n.id];
    else {
      const ins = Array.from({ length: pinsOf(n) }, (_, pin) => {
        const w = c.wires.find((x) => x.to === id && x.pin === pin);
        return w ? get(w.from) : false;
      });
      v = n.type === "out" ? ins[0] : gate(n.gate, ins);
    }
    visiting.delete(id);
    val[id] = v;
    return v;
  };
  for (const n of c.nodes) get(n.id);
  return val;
}

/** All input combinations (first input is the most significant bit) with every output. */
export function truthTable(c: Circuit) {
  const ins = c.nodes.filter((n) => n.type === "in");
  const outs = c.nodes.filter((n) => n.type === "out");
  const rows: { inputs: boolean[]; outputs: boolean[] }[] = [];
  for (let m = 0; m < 2 ** ins.length; m++) {
    const values: Record<string, boolean> = {};
    ins.forEach((n, i) => (values[n.id] = !!((m >> (ins.length - 1 - i)) & 1)));
    const v = evaluate(c, values);
    rows.push({ inputs: ins.map((n) => values[n.id]), outputs: outs.map((n) => v[n.id]) });
  }
  return { inputs: ins.map((n) => (n.type === "in" ? n.label : "")), outputs: outs.map((n) => (n.type === "out" ? n.label : "")), rows };
}

/* ---------- Boolean expressions ---------- */

type Ast = { t: "var"; v: string } | { t: "const"; v: boolean } | { t: "not"; a: Ast } | { t: "and" | "or" | "xor"; a: Ast; b: Ast };

/**
 * Parses A·B + C', A.B+!C, (A+B)'C, A^B, A⊕B. Juxtaposition (AB) means AND.
 * Variables are single capital letters A–Z; 0 and 1 are constants.
 */
export function parseExpr(src: string): { ast: Ast; vars: string[] } {
  const s = src.replace(/\s+/g, "").replace(/[·∙*&]/g, ".").replace(/[¬~]/g, "!").replace(/[|∨]/g, "+").replace(/[⊕]/g, "^").replace(/’/g, "'");
  let i = 0;
  const vars = new Set<string>();
  const fail = (m: string): never => {
    throw new Error(`${m} (অবস্থান ${i + 1})`);
  };
  const peek = () => s[i];
  function or(): Ast {
    let a = xor();
    while (peek() === "+") {
      i++;
      a = { t: "or", a, b: xor() };
    }
    return a;
  }
  function xor(): Ast {
    let a = and();
    while (peek() === "^") {
      i++;
      a = { t: "xor", a, b: and() };
    }
    return a;
  }
  function and(): Ast {
    let a = unary();
    for (;;) {
      if (peek() === ".") {
        i++;
        a = { t: "and", a, b: unary() };
      } else if (peek() && /[A-Z01(!]/.test(peek())) a = { t: "and", a, b: unary() };
      else return a;
    }
  }
  function unary(): Ast {
    if (peek() === "!") {
      i++;
      return { t: "not", a: unary() };
    }
    let a = atom();
    while (peek() === "'") {
      i++;
      a = { t: "not", a };
    }
    return a;
  }
  function atom(): Ast {
    const c = peek();
    if (c === "(") {
      i++;
      const a = or();
      if (peek() !== ")") fail("বন্ধনী ‘)’ নেই");
      i++;
      return a;
    }
    if (c === "0" || c === "1") {
      i++;
      return { t: "const", v: c === "1" };
    }
    if (c && /[A-Z]/.test(c)) {
      i++;
      vars.add(c);
      return { t: "var", v: c };
    }
    return fail(c ? `অপ্রত্যাশিত চিহ্ন ‘${c}’` : "রাশি অসম্পূর্ণ");
  }
  if (!s) fail("রাশি খালি");
  const ast = or();
  if (i < s.length) fail(`অপ্রত্যাশিত চিহ্ন ‘${s[i]}’`);
  return { ast, vars: [...vars].sort() };
}

export function evalAst(a: Ast, env: Record<string, boolean>): boolean {
  switch (a.t) {
    case "var":
      return !!env[a.v];
    case "const":
      return a.v;
    case "not":
      return !evalAst(a.a, env);
    case "and":
      return evalAst(a.a, env) && evalAst(a.b, env);
    case "or":
      return evalAst(a.a, env) || evalAst(a.b, env);
    case "xor":
      return evalAst(a.a, env) !== evalAst(a.b, env);
  }
}

/** Minterms (rows where the expression is 1) over its variables in alphabetical order. */
export function mintermsOf(src: string): { vars: string[]; minterms: number[] } {
  const { ast, vars } = parseExpr(src);
  if (vars.length > 5) throw new Error("সর্বোচ্চ ৫টি চলক (A–E) নেওয়া যায়");
  const minterms: number[] = [];
  for (let m = 0; m < 2 ** vars.length; m++) {
    const env: Record<string, boolean> = {};
    vars.forEach((v, k) => (env[v] = !!((m >> (vars.length - 1 - k)) & 1)));
    if (evalAst(ast, env)) minterms.push(m);
  }
  return { vars, minterms };
}

type Imp = { bits: string; covers: number[] };

/** Simplest sum of products by Quine–McCluskey (prime implicants, then essential + greedy cover). */
export function simplify(vars: string[], minterms: number[]): string {
  const n = vars.length;
  if (!minterms.length) return "0";
  if (minterms.length === 2 ** n) return "1";
  let groups: Imp[] = minterms.map((m) => ({ bits: m.toString(2).padStart(n, "0"), covers: [m] }));
  const primes: Imp[] = [];
  while (groups.length) {
    const used = new Set<number>();
    const next = new Map<string, Imp>();
    for (let a = 0; a < groups.length; a++)
      for (let b = a + 1; b < groups.length; b++) {
        const x = groups[a].bits;
        const y = groups[b].bits;
        let diff = -1;
        let count = 0;
        for (let k = 0; k < n; k++)
          if (x[k] !== y[k]) {
            diff = k;
            count++;
          }
        if (count !== 1 || x[diff] === "-" || y[diff] === "-") continue;
        const bits = x.slice(0, diff) + "-" + x.slice(diff + 1);
        used.add(a).add(b);
        if (!next.has(bits)) next.set(bits, { bits, covers: [...new Set([...groups[a].covers, ...groups[b].covers])].sort((p, q) => p - q) });
      }
    groups.forEach((g, k) => !used.has(k) && !primes.some((p) => p.bits === g.bits) && primes.push(g));
    groups = [...next.values()];
  }
  const left = new Set(minterms);
  const chosen: Imp[] = [];
  for (const m of minterms) {
    const covering = primes.filter((p) => p.covers.includes(m));
    if (covering.length === 1 && !chosen.includes(covering[0])) chosen.push(covering[0]);
  }
  chosen.forEach((p) => p.covers.forEach((m) => left.delete(m)));
  while (left.size) {
    const best = primes
      .filter((p) => !chosen.includes(p))
      .sort((p, q) => q.covers.filter((m) => left.has(m)).length - p.covers.filter((m) => left.has(m)).length || dashes(q) - dashes(p))[0];
    chosen.push(best);
    best.covers.forEach((m) => left.delete(m));
  }
  const term = (p: Imp) =>
    [...p.bits]
      .map((b, k) => (b === "-" ? "" : b === "1" ? vars[k] : `${vars[k]}'`))
      .join("") || "1";
  return chosen
    .map(term)
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .join(" + ");
}
const dashes = (p: Imp) => [...p.bits].filter((b) => b === "-").length;

/** Canonical sum of products (Σ of minterms) written out, e.g. A'B + AB'. */
export function canonicalSop(vars: string[], minterms: number[]): string {
  if (!minterms.length) return "0";
  return minterms
    .map((m) =>
      vars
        .map((v, k) => (((m >> (vars.length - 1 - k)) & 1) ? v : `${v}'`))
        .join(""),
    )
    .join(" + ");
}

/** Gates needed to build an expression as it is written (each NOT once per variable, two-input gates). */
export function gateCount(src: string): number {
  if (src === "0" || src === "1") return 0;
  const nots = new Set<string>();
  let n = 0;
  const walk = (a: Ast) => {
    if (a.t === "not") {
      if (a.a.t === "var") nots.add(a.a.v);
      else n++;
      walk(a.a);
    } else if ("b" in a) {
      n++;
      walk(a.a);
      walk(a.b);
    }
  };
  walk(parseExpr(src).ast);
  return n + nots.size;
}

/** The Boolean expression an output of a circuit works out to, over its inputs' labels. Null while a pin is open. */
export function circuitExpr(c: Circuit, id: string): string | null {
  const n = c.nodes.find((x) => x.id === id);
  if (!n) return null;
  if (n.type === "in") return n.label;
  const parts = Array.from({ length: pinsOf(n) }, (_, pin) => {
    const w = c.wires.find((x) => x.to === id && x.pin === pin);
    return w ? circuitExpr(c, w.from) : null;
  });
  if (parts.some((p) => p === null)) return null;
  const [a, b] = parts as string[];
  if (n.type === "out") return a;
  const wrap = (x: string) => (/^(.[^\s]?|\(.*\)'?)$/.test(x) && !/^\(.*\).*\(.*\)'?$/.test(x) ? x : `(${x})`);
  switch (n.gate) {
    case "NOT":
      return `${/^[A-Za-z]+$/.test(a) ? a : `(${a})`}'`;
    case "AND":
      return `${wrap(a)}·${wrap(b)}`;
    case "OR":
      return `${a} + ${b}`;
    case "NAND":
      return `(${wrap(a)}·${wrap(b)})'`;
    case "NOR":
      return `(${a} + ${b})'`;
    case "XOR":
      return `${wrap(a)} ⊕ ${wrap(b)}`;
    case "XNOR":
      return `(${wrap(a)} ⊕ ${wrap(b)})'`;
  }
}
