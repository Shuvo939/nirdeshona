import { describe, expect, it } from "vitest";

import { CIRCUIT_DEFS, labCircuit, sameExpr, truthRows, wrongLabels } from "./circuits";
import { canWire, type Circuit } from "./logic";
import { CHAPTERS } from "./content";

describe("lesson circuits", () => {
  it("every gate's label is what the gate gives", () => {
    for (const [k, d] of Object.entries(CIRCUIT_DEFS)) expect(wrongLabels(d), k).toEqual([]);
  });
  it("every circuit can be built in the lab", () => {
    for (const [k, d] of Object.entries(CIRCUIT_DEFS)) {
      const c = labCircuit(d);
      const built: Circuit = { nodes: c.nodes, wires: [] };
      for (const w of c.wires) {
        expect(canWire(built, w), `${k} ${w.from}→${w.to}`).toBe(true);
        built.wires.push(w);
      }
    }
  });
  it("truth tables count up in binary", () => {
    expect(truthRows(["A", "B"], ["AB"])).toEqual([["A", "B", "AB"], ["0", "0", "0"], ["0", "1", "0"], ["1", "0", "0"], ["1", "1", "1"]]);
  });
  it("lessons place only circuits that exist", () => {
    for (const c of CHAPTERS) for (const l of c.lessons) for (const b of l.blocks) if (b.t === "figure" && b.fig === "logic-circuit") expect(Object.keys(CIRCUIT_DEFS), l.slug).toContain(b.props?.preset);
  });
  it("each line of a worked Boolean example equals the one before it", () => {
    const bad: string[] = [];
    const bool = /^[A-Z01()'+·⊕ ]+$/;
    for (const l of CHAPTERS[2].lessons)
      for (const b of l.blocks) {
        if (b.t !== "example") continue;
        const lines = [b.given, ...b.steps, b.answer].map((s) => s.split(" [")[0].replace(/^= /, "").trim());
        if (!bool.test(lines[0])) continue;
        for (const s of lines.slice(1)) if (bool.test(s) && !sameExpr(lines[0], s)) bad.push(`${l.slug}: ${lines[0]} ≠ ${s}`);
      }
    expect(bad).toEqual([]);
  });
});
