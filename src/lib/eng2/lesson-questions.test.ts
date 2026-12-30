import { describe, expect, it } from "vitest";

import { ENG2_UNITS } from "./source";

/** The board sets no multiple choice in this paper: in the lessons, picking an answer is at most 30% of a module's questions. */
const PICKED = new Set(["mcq", "tf", "multi"]);
describe("questions of the lessons", () => {
  it.each(ENG2_UNITS.map((u) => [u.n + 1, u] as const))("module %i is mostly written answers", (_, u) => {
    const all = u.lessons.flatMap((l) => l.checks);
    const picked = all.filter((c) => PICKED.has(c.kind ?? "mcq"));
    expect(all.length).toBeGreaterThan(40);
    expect(picked.length / all.length).toBeLessThanOrEqual(0.3);
    // And every lesson ends with written ones, as the board asks.
    for (const l of u.lessons) expect(l.checks.slice(-3).every((c) => !PICKED.has(c.kind ?? "mcq") && c.kind !== "match"), l.slug).toBe(true);
  });
});
