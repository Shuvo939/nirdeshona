import { evaluate, parseExpr, evalAst, type Circuit, type GateKind, type Node, type Wire } from "./logic";

/*
 * The logic circuits HSC ICT lessons draw. Each one is written as gates and what feeds them, with the
 * expression every gate gives; circuits.test.ts checks each expression against the circuit itself, so a
 * diagram, its labels and its truth table can't disagree. Drawn by components/ict/figures/circuit.tsx.
 */

/** y is a row number (0 at the top); `from` lists the nodes feeding the gate, top pin first. */
type GateDef = { g: GateKind; y: number; from: [string] | [string, string]; e?: string; /** Not further left than this column, to line up with its neighbours. */ c?: number };
/** `names`: what a one-letter signal is called on the drawing (P → E₀). */
export type CircuitDef = { title: string; names?: Record<string, string>; in: Record<string, number>; gates: Record<string, GateDef>; out: Record<string, { y: number; from: string }> };

const not = (y: number, a: string, e?: string): GateDef => ({ g: "NOT", y, from: [a], e });
const G = (g: GateKind) => (y: number, a: string, b: string, e?: string): GateDef => ({ g, y, from: [a, b], e });
const [and, or, nand, nor, xor, xnor] = (["AND", "OR", "NAND", "NOR", "XOR", "XNOR"] as const).map(G);

export const CIRCUIT_DEFS: Record<string, CircuitDef> = {
  "gate-or": { title: "OR গেট", in: { A: 0, B: 1 }, gates: { g: or(0.5, "A", "B", "A+B") }, out: { Y: { y: 0.5, from: "g" } } },
  "gate-and": { title: "AND গেট", in: { A: 0, B: 1 }, gates: { g: and(0.5, "A", "B", "AB") }, out: { Y: { y: 0.5, from: "g" } } },
  "gate-not": { title: "NOT গেট", in: { A: 0 }, gates: { g: not(0, "A", "A'") }, out: { Y: { y: 0, from: "g" } } },
  "or-3": { title: "দুটি OR দিয়ে তিন ইনপুটের OR", in: { A: 0, B: 1, C: 2 }, gates: { g: or(0.5, "A", "B", "A+B"), h: or(1.2, "g", "C", "A+B+C") }, out: { Y: { y: 1.2, from: "h" } } },
  "nand-made": { title: "AND ও NOT মিলে NAND", in: { A: 0, B: 1 }, gates: { g: and(0.5, "A", "B", "AB"), n: not(0.5, "g", "(AB)'") }, out: { Y: { y: 0.5, from: "n" } } },
  "nor-made": { title: "OR ও NOT মিলে NOR", in: { A: 0, B: 1 }, gates: { g: or(0.5, "A", "B", "A+B"), n: not(0.5, "g", "(A+B)'") }, out: { Y: { y: 0.5, from: "n" } } },
  "nand-not": { title: "NAND দিয়ে NOT", in: { A: 0 }, gates: { g: nand(0, "A", "A", "A'") }, out: { Y: { y: 0, from: "g" } } },
  "nand-and": { title: "NAND দিয়ে AND", in: { A: 0, B: 1 }, gates: { g: nand(0.5, "A", "B", "(AB)'"), h: nand(0.5, "g", "g", "AB") }, out: { Y: { y: 0.5, from: "h" } } },
  "nand-or": { title: "NAND দিয়ে OR", in: { A: 0, B: 1.6 }, gates: { a: nand(0, "A", "A", "A'"), b: nand(1.6, "B", "B", "B'"), h: nand(0.8, "a", "b", "A+B") }, out: { Y: { y: 0.8, from: "h" } } },
  "nor-not": { title: "NOR দিয়ে NOT", in: { A: 0 }, gates: { g: nor(0, "A", "A", "A'") }, out: { Y: { y: 0, from: "g" } } },
  "nor-or": { title: "NOR দিয়ে OR", in: { A: 0, B: 1 }, gates: { g: nor(0.5, "A", "B", "(A+B)'"), h: nor(0.5, "g", "g", "A+B") }, out: { Y: { y: 0.5, from: "h" } } },
  "nor-and": { title: "NOR দিয়ে AND", in: { A: 0, B: 1.6 }, gates: { a: nor(0, "A", "A", "A'"), b: nor(1.6, "B", "B", "B'"), h: nor(0.8, "a", "b", "AB") }, out: { Y: { y: 0.8, from: "h" } } },
  "demorgan-1": { title: "NOR = পূরকগুলোর AND", in: { A: 0.4, B: 2 }, gates: { a: not(1.2, "A", "A'"), b: not(2.2, "B", "B'"), l: nor(0, "A", "B", "(A+B)'"), r: and(1.7, "a", "b", "A'B'") }, out: { L: { y: 0, from: "l" }, R: { y: 1.7, from: "r" } } },
  "demorgan-2": { title: "NAND = পূরকগুলোর OR", in: { A: 0.4, B: 2 }, gates: { a: not(1.2, "A", "A'"), b: not(2.2, "B", "B'"), l: nand(0, "A", "B", "(AB)'"), r: or(1.7, "a", "b", "A'+B'") }, out: { L: { y: 0, from: "l" }, R: { y: 1.7, from: "r" } } },
  "xor-basic": { title: "মৌলিক গেট দিয়ে XOR", in: { A: 0, B: 2 }, gates: { a: not(0.4, "A", "A'"), b: not(1.6, "B", "B'"), p: and(0.5, "a", "B", "A'B"), q: and(1.7, "A", "b", "AB'"), o: or(1.1, "p", "q", "A⊕B") }, out: { Y: { y: 1.1, from: "o" } } },
  "xor-nand": { title: "চারটি NAND দিয়ে XOR", in: { A: 0, B: 2 }, gates: { m: nand(1, "A", "B", "(AB)'"), p: nand(0.2, "A", "m", "A'+B"), q: nand(1.8, "m", "B", "A+B'"), o: nand(1, "p", "q", "A⊕B") }, out: { Y: { y: 1, from: "o" } } },
  "xor-nor": { title: "পাঁচটি NOR দিয়ে XOR", in: { A: 0, B: 2 }, gates: { m: nor(1, "A", "B", "(A+B)'"), p: nor(0.2, "A", "m", "A'B"), q: nor(1.8, "m", "B", "AB'"), o: nor(1, "p", "q", "(A⊕B)'"), n: nor(1, "o", "o", "A⊕B") }, out: { Y: { y: 1, from: "n" } } },
  "xnor-basic": { title: "মৌলিক গেট দিয়ে XNOR", in: { A: 0, B: 2 }, gates: { a: nor(0.4, "A", "B", "(A+B)'"), b: and(1.7, "A", "B", "AB"), o: or(1.05, "a", "b", "(A⊕B)'") }, out: { Y: { y: 1.05, from: "o" } } },
  "fn-sop": { title: "Y = A'B + BC", in: { A: 0, B: 1, C: 2 }, gates: { a: not(0, "A", "A'"), p: and(0.4, "a", "B", "A'B"), q: and(1.6, "B", "C", "BC"), o: or(1, "p", "q", "A'B+BC") }, out: { Y: { y: 1, from: "o" } } },
  "fn-simple": { title: "সরল করার পরে Y = B(A' + C)", in: { A: 0, B: 1, C: 2 }, gates: { a: not(0, "A", "A'"), o: or(1.5, "a", "C", "A'+C"), p: and(1, "B", "o", "B(A'+C)") }, out: { Y: { y: 1, from: "p" } } },
  "fn-read": { title: "সার্কিট দেখে সমীকরণ", in: { A: 0, B: 1, C: 2 }, gates: { p: or(0.5, "A", "B", "A+B"), n: not(2, "C", "C'"), o: and(1.2, "p", "n", "(A+B)C'") }, out: { Y: { y: 1.2, from: "o" } } },
  "encoder-4to2": { title: "৪ থেকে ২ লাইন এনকোডার", names: { P: "E₀", Q: "E₁", R: "E₂", S: "E₃" }, in: { P: 0, Q: 1, R: 2, S: 3 }, gates: { x: or(2.4, "R", "S", "R+S"), y: or(1.1, "Q", "S", "Q+S") }, out: { X: { y: 2.4, from: "x" }, Y: { y: 1.1, from: "y" } } },
  "decoder-2to4": {
    title: "২ থেকে ৪ লাইন ডিকোডার",
    names: { D0: "D₀", D1: "D₁", D2: "D₂", D3: "D₃" },
    in: { X: 0.6, Y: 2.4 },
    gates: { a: not(0.4, "X", "X'"), b: not(2.6, "Y", "Y'"), d0: and(0, "a", "b", "X'Y'"), d1: and(1, "a", "Y", "X'Y"), d2: and(2, "X", "b", "XY'"), d3: { ...and(3, "X", "Y", "XY"), c: 2 } },
    out: { D0: { y: 0, from: "d0" }, D1: { y: 1, from: "d1" }, D2: { y: 2, from: "d2" }, D3: { y: 3, from: "d3" } },
  },
  "half-adder": { title: "হাফ অ্যাডার", in: { A: 0, B: 1.4 }, gates: { x: xor(0.1, "A", "B", "A⊕B"), n: and(1.3, "A", "B", "AB") }, out: { S: { y: 0.1, from: "x" }, C: { y: 1.3, from: "n" } } },
  "half-adder-basic": { title: "মৌলিক গেট দিয়ে হাফ অ্যাডার", in: { A: 0, B: 2 }, gates: { a: not(0.4, "A", "A'"), b: not(1.6, "B", "B'"), p: and(0.5, "a", "B", "A'B"), q: and(1.7, "A", "b", "AB'"), n: and(2.8, "A", "B", "AB"), o: or(1.1, "p", "q", "A⊕B") }, out: { S: { y: 1.1, from: "o" }, C: { y: 2.8, from: "n" } } },
  "full-adder": {
    title: "দুটি হাফ অ্যাডার ও একটি OR দিয়ে ফুল অ্যাডার",
    names: { C: "Cᵢ", K: "Cₒ" },
    in: { A: 0, B: 1, C: 2.4 },
    gates: { x: xor(0.4, "A", "B", "A⊕B"), m: and(1.7, "A", "B", "AB"), s: xor(0.5, "x", "C", "A⊕B⊕C"), n: and(2.4, "x", "C", "(A⊕B)C"), o: or(2, "m", "n", "AB+(A⊕B)C") },
    out: { S: { y: 0.5, from: "s" }, K: { y: 2, from: "o" } },
  },
  "xnor-gate": { title: "XNOR গেট", in: { A: 0, B: 1 }, gates: { g: xnor(0.5, "A", "B", "(A⊕B)'") }, out: { Y: { y: 0.5, from: "g" } } },
};

export type Placed = { cols: number; col: Record<string, number>; row: Record<string, number>; circuit: Circuit; def: CircuitDef };

/** The definition as a circuit the engine runs, each gate one column right of whatever feeds it. */
export function placeCircuit(def: CircuitDef): Placed {
  const col: Record<string, number> = {};
  const row: Record<string, number> = {};
  for (const [k, y] of Object.entries(def.in)) {
    col[k] = 0;
    row[k] = y;
  }
  const depth = (id: string): number => (col[id] ??= Math.max(def.gates[id].c ?? 1, 1 + Math.max(...def.gates[id].from.map(depth))));
  for (const [k, g] of Object.entries(def.gates)) {
    depth(k);
    row[k] = g.y;
  }
  const cols = Math.max(...Object.values(col)) + 1;
  const nodes: Node[] = [];
  const wires: Wire[] = [];
  for (const k of Object.keys(def.in)) nodes.push({ id: k, type: "in", label: k, x: 0, y: 0 });
  for (const [k, g] of Object.entries(def.gates)) {
    nodes.push({ id: k, type: "gate", gate: g.g, x: 0, y: 0 });
    g.from.forEach((f, pin) => wires.push({ from: f, to: k, pin }));
  }
  for (const [k, o] of Object.entries(def.out)) {
    const id = `out:${k}`;
    nodes.push({ id, type: "out", label: k, x: 0, y: 0 });
    wires.push({ from: o.from, to: id, pin: 0 });
    col[id] = cols;
    row[id] = o.y;
  }
  return { cols, col, row, circuit: { nodes, wires }, def };
}

/** The same circuit spread over the Circuit Lab's board, ready to edit there. */
export function labCircuit(def: CircuitDef): Circuit {
  const p = placeCircuit(def);
  const maxRow = Math.max(...Object.values(p.row), 1);
  return {
    wires: p.circuit.wires,
    nodes: p.circuit.nodes.map((n) => ({ ...n, x: Math.round(n.type === "in" ? 20 : n.type === "out" ? 590 : 20 + (p.col[n.id] * 570) / p.cols - 10), y: Math.round(24 + (p.row[n.id] * 290) / maxRow) })),
  };
}

/** Labels that don't match what their gate really gives (empty when the drawing is right). */
export function wrongLabels(def: CircuitDef): string[] {
  const p = placeCircuit(def);
  const ins = Object.keys(def.in);
  const wrong = new Set<string>();
  for (let m = 0; m < 2 ** ins.length; m++) {
    const env = Object.fromEntries(ins.map((k, i) => [k, !!((m >> i) & 1)]));
    const v = evaluate(p.circuit, env);
    for (const [k, g] of Object.entries(def.gates)) if (g.e && evalAst(parseExpr(g.e).ast, env) !== v[k]) wrong.add(`${k}: ${g.e}`);
  }
  return [...wrong];
}

/** A truth table as a lesson's table rows: the inputs, then each expression worked out. `heads` renames columns. */
export function truthRows(vars: string[], exprs: string[], heads: string[] = exprs): string[][] {
  const asts = exprs.map((e) => parseExpr(e).ast);
  const rows = Array.from({ length: 2 ** vars.length }, (_, m) => {
    const env = Object.fromEntries(vars.map((v, k) => [v, !!((m >> (vars.length - 1 - k)) & 1)]));
    return [...vars.map((v) => (env[v] ? "1" : "0")), ...asts.map((a) => (evalAst(a, env) ? "1" : "0"))];
  });
  return [[...vars, ...heads], ...rows];
}

/** Are two expressions equal for every input? Used to check the working shown in lessons. */
export function sameExpr(a: string, b: string): boolean {
  const vars = [...new Set([...parseExpr(a).vars, ...parseExpr(b).vars])];
  const [x, y] = [parseExpr(a).ast, parseExpr(b).ast];
  for (let m = 0; m < 2 ** vars.length; m++) {
    const env = Object.fromEntries(vars.map((v, k) => [v, !!((m >> k) & 1)]));
    if (evalAst(x, env) !== evalAst(y, env)) return false;
  }
  return true;
}
