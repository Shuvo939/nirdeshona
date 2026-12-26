import { describe, expect, it } from "vitest";

import { CIRCUIT_DEFS, labCircuit } from "./circuits";
import { circuitExpr, evaluate, gateCount, mintermsOf, truthTable } from "./logic";
import { linkLoad, resilience, route, splitSubnet } from "./net";
import { addColumns, binaryAdd, signedValue, utf8Bits } from "./number";

describe("lab tools", () => {
  it("adds column by column like the whole sum", () => {
    for (let a = 0; a < 32; a++)
      for (let b = 0; b < 32; b++) {
        const x = a.toString(2).padStart(5, "0");
        const y = b.toString(2).padStart(5, "0");
        const c = addColumns(x, y);
        const s = (c[4].out ? "1" : "") + c.map((k) => k.bit).reverse().join("");
        expect(s).toBe(binaryAdd(x, y).result);
      }
  });
  it("reads signed values and UTF-8 bytes", () => {
    expect([signedValue("11111111"), signedValue("10000000"), signedValue("0101")]).toEqual([-1, -128, 5]);
    expect([utf8Bits("A").length, utf8Bits("অ").length]).toEqual([1, 3]);
  });
  it("counts gates", () => {
    expect(gateCount("AB + AB'")).toBe(4);
    expect(gateCount("A")).toBe(0);
    expect(gateCount("(A+B)'")).toBe(2);
  });
  it("writes a circuit's expression that means the same as its truth table", () => {
    for (const [k, def] of Object.entries(CIRCUIT_DEFS)) {
      const c = labCircuit(def);
      const ins = c.nodes.filter((n) => n.type === "in");
      // One-letter names so the parser can read the result back.
      ins.forEach((n, i) => (n.type === "in" ? (n.label = "ABCDEFGH"[i]) : 0));
      if (ins.length > 5) continue;
      const t = truthTable(c);
      c.nodes.filter((n) => n.type === "out").forEach((o, oi) => {
        const e = circuitExpr(c, o.id);
        if (!e) return;
        const { vars, minterms } = mintermsOf(e);
        t.rows.forEach((r) => {
          const m = vars.reduce((x, v) => x * 2 + Number(r.inputs["ABCDEFGH".indexOf(v)]), 0);
          expect(minterms.includes(m), `${k} ${e}`).toBe(r.outputs[oi]);
        });
      });
      expect(Object.keys(evaluate(c, {})).length).toBe(c.nodes.length);
    }
  });
  it("splits networks and compares topologies", () => {
    expect(splitSubnet("192.168.1.7", 24, 2).map((s) => s.network)).toEqual(["192.168.1.0", "192.168.1.64", "192.168.1.128", "192.168.1.192"]);
    expect(resilience("mesh", 5).cable).toBe(100);
    expect(resilience("star", 5).node).toBe(0);
    expect(resilience("ring", 5).cable).toBe(100);
    expect(resilience("ring", 5, true).cable).toBeLessThan(100);
    expect(resilience("bus", 5).cable).toBe(0);
  });
  it("finds the way and the busiest link", () => {
    expect(route([["A", "B"], ["B", "C"], ["C", "A"]], "C", "B", true)).toEqual(["C", "A", "B"]);
    const load = linkLoad([["SW", "PC1"], ["SW", "PC2"], ["SW", "PC3"]], ["PC1", "PC2", "PC3"]);
    expect(load).toEqual({ "SW|PC1": 4, "SW|PC2": 4, "SW|PC3": 4 });
  });
});
