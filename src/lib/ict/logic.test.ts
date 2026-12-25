import { describe, expect, it } from "vitest";

import { canWire, evaluate, gate, mintermsOf, simplify, truthTable, type Circuit } from "./logic";

describe("logic", () => {
  it("gates follow their truth tables", () => {
    expect([0, 1, 2, 3].map((m) => gate("XOR", [!!(m & 2), !!(m & 1)]))).toEqual([false, true, true, false]);
    expect(gate("NAND", [true, true])).toBe(false);
    expect(gate("NOR", [false, false])).toBe(true);
    expect(gate("XNOR", [true, true])).toBe(true);
  });
  it("evaluates a half adder and refuses loops", () => {
    const c: Circuit = {
      nodes: [
        { id: "a", type: "in", label: "A", x: 0, y: 0 },
        { id: "b", type: "in", label: "B", x: 0, y: 0 },
        { id: "x", type: "gate", gate: "XOR", x: 0, y: 0 },
        { id: "n", type: "gate", gate: "AND", x: 0, y: 0 },
        { id: "s", type: "out", label: "S", x: 0, y: 0 },
        { id: "c", type: "out", label: "C", x: 0, y: 0 },
      ],
      wires: [
        { from: "a", to: "x", pin: 0 },
        { from: "b", to: "x", pin: 1 },
        { from: "a", to: "n", pin: 0 },
        { from: "b", to: "n", pin: 1 },
        { from: "x", to: "s", pin: 0 },
        { from: "n", to: "c", pin: 0 },
      ],
    };
    const v = evaluate(c, { a: true, b: true });
    expect([v.s, v.c]).toEqual([false, true]);
    expect(truthTable(c).rows.map((r) => r.outputs.map(Number).join(""))).toEqual(["00", "10", "10", "01"]);
    expect(canWire(c, { from: "s", to: "x", pin: 0 })).toBe(false);
    const loop: Circuit = { nodes: [...c.nodes, { id: "g", type: "gate", gate: "OR", x: 0, y: 0 }], wires: [{ from: "x", to: "g", pin: 0 }] };
    expect(canWire({ nodes: loop.nodes, wires: [] }, { from: "g", to: "x", pin: 0 })).toBe(true);
    expect(canWire(loop, { from: "g", to: "x", pin: 1 })).toBe(false);
    expect(canWire({ nodes: loop.nodes, wires: [{ from: "x", to: "g", pin: 0 }, { from: "g", to: "n", pin: 0 }] }, { from: "n", to: "x", pin: 0 })).toBe(false);
  });
  it("simplifies Boolean expressions", () => {
    const s = (e: string) => {
      const { vars, minterms } = mintermsOf(e);
      return simplify(vars, minterms);
    };
    expect(s("AB + AB'")).toBe("A");
    expect(s("A + A'B")).toBe("A + B");
    expect(s("(A+B)(A+C)")).toBe("A + BC");
    expect(s("A'B'C + A'BC + AB'C + ABC")).toBe("C");
    expect(s("A^B")).toBe("A'B + AB'");
    expect(s("A + A'")).toBe("1");
    expect(s("A A'")).toBe("0");
    expect(() => mintermsOf("A + ")).toThrow();
  });
});
