import { describe, expect, it } from "vitest";

import { ENG1_UNITS } from "@/lib/eng1/source";
import { ENG2_UNITS } from "@/lib/eng2/source";
import { kindOf } from "@/lib/ict/questions";

import { pickSprint, quick } from "./sprint";

const seq = () => {
  let x = 7;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};

describe("the five-minute challenge", () => {
  for (const [name, units] of [["eng1", ENG1_UNITS], ["eng2", ENG2_UNITS]] as const) {
    it(`${name}: every unit has ten quick questions, mostly typed over the whole course`, () => {
      for (const u of units) expect(u.lessons.flatMap((l) => l.checks).filter(quick).length, u.slug).toBeGreaterThanOrEqual(10);
      const all = units.flatMap((u) => u.lessons.map((l) => ({ key: `${u.n}/${l.slug}`, checks: l.checks })));
      const got = pickSprint(all, 20, seq());
      expect(got).toHaveLength(20);
      expect(new Set(got.map((g) => g.q.q)).size).toBe(20);
      expect(got.filter((g) => ["fill", "number"].includes(kindOf(g.q))).length).toBeGreaterThanOrEqual(14);
    });
  }
  it("gives what there is when there is less, and never the same question twice", () => {
    const q = { q: "a ___", kind: "fill" as const, accept: ["b"], why: "w" };
    expect(pickSprint([{ key: "x", checks: [q, q] }, { key: "y", checks: [q] }], 20, seq())).toHaveLength(1);
  });
});
