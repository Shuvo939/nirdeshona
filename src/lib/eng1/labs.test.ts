import { describe as about, expect, it } from "vitest";

import { numbersIn, type Chart } from "./chart";
import { describe, toHundred } from "./describe";
import { boxed, fits, FLOW_TEXTS, GAP_TEXTS, PLOTS, SHORT_TEXTS, shortened, wordCount } from "./lab-texts";
import { allSets, ENG1_ITEMS } from "./source";

about("texts of the 1st Paper's labs", () => {
  it("a summary of the main sentences is about a third of the passage", () => {
    for (const [i, x] of SHORT_TEXTS.entries()) {
      const whole = wordCount(x.lines.map((l) => l.t).join(" "));
      const out = x.lines.flatMap((l, k) => ("drop" in l ? [k] : []));
      expect(out.length, x.name).toBeGreaterThanOrEqual(2);
      for (const t of [shortened(i, out), x.best]) expect(wordCount(t) / whole, `${x.name}: ${wordCount(t)}/${whole}`).toBeLessThan(0.5);
      for (const l of x.lines) if ("short" in l) expect(l.short).toMatch(/^[A-Z].*\.$/);
    }
  });
  it("a flow chart has one right chip for each box, built like the first", () => {
    for (const [i, x] of FLOW_TEXTS.entries()) {
      for (let box = 1; box <= 5; box++) expect(x.chips.filter((_, k) => boxed(i, k, box) === "right"), `${x.name} ${box}`).toHaveLength(1);
      for (const c of x.chips) if (c.box === undefined || c.form !== x.first.form) expect(c.why, c.t).toBeTruthy();
      for (const c of x.chips.filter((c) => c.form === "ing")) expect(c.t).toMatch(/^[A-Z][a-z]+ing\b/);
    }
  });
  it("the signals of a gap are words beside it, and its answers fit", () => {
    for (const x of GAP_TEXTS) {
      expect(x.pieces).toHaveLength(x.gaps.length + 1);
      for (const [i, g] of x.gaps.entries()) {
        for (const n of g.near) expect(`${x.pieces[i]}|${x.pieces[i + 1]}`, n).toContain(n);
        expect(fits(g, ` ${g.answers[0].toUpperCase()} `)).toBe(true);
      }
    }
  });
  it("every stage of a story has one way that goes on", () => {
    for (const p of PLOTS) for (const s of p.stages) {
      expect(s).toHaveLength(3);
      expect(s.filter((c) => c.ok)).toHaveLength(1);
    }
  });
  it("give away no practice set", () => {
    const all = ENG1_ITEMS.flatMap(allSets).map((x) => JSON.stringify(x)).join(" ");
    for (const t of [...FLOW_TEXTS.map((x) => x.passage.slice(0, 60)), ...SHORT_TEXTS.flatMap((x) => x.lines.map((l) => l.t)), ...PLOTS.map((p) => p.cue), ...GAP_TEXTS.map((x) => x.pieces[0])]) expect(all.includes(t), t).toBe(false);
  });
});

about("sentences from a chart's numbers", () => {
  const chart = (values: number[], x = ["2019", "2020", "2021", "2022", "2023"]): Chart => ({ kind: "bar", title: "The Number of Cyclists in a Town", unit: "", x, series: [{ name: "a", values }] });
  it("use only numbers of the chart and say the right way", () => {
    for (const v of [[10, 20, 30, 40, 50], [50, 40, 30, 20, 10], [20, 50, 10, 40, 30], [20, 30, 10, 30, 20], [7, 7, 7, 7, 7], [0, 5, 9, 2, 0]]) {
      const c = chart(v);
      for (const l of describe(c, true, "cyclists")) for (const n of numbersIn(l.t)) expect([...v, 2019, 2020, 2021, 2022, 2023], `${v}: ${l.t}`).toContain(n);
    }
    expect(describe(chart([10, 20, 30, 40, 50]), true, "x")[1].t).toContain("steady rise");
    expect(describe(chart([50, 40, 30, 20, 10]), true, "x")[1].t).toContain("steady fall");
    expect(describe(chart([20, 50, 10, 40, 30]), true, "x")[1].t).toContain("rose, though");
  });
  it("compare things with the right words", () => {
    const of = (v: number[]) => describe(chart(v, ["Bus", "Cycle", "Train", "Car", "Boat"]), false, "x")[3].t;
    expect(of([40, 20, 10, 5, 5])).toBe("The figure for Bus is twice that of Cycle.");
    expect(of([45, 20, 10, 5, 5])).toBe("The figure for Bus is more than twice that of Cycle.");
    expect(of([30, 20, 10, 5, 5])).toBe("Bus is ahead of Cycle by 10.");
    expect(of([30, 30, 10, 5, 5])).toBe("Bus and Cycle share the first place with 30 each.");
  });
  it("a pie is always whole", () => {
    for (const v of [[1, 1, 1], [0, 0, 0, 0, 0], [33, 33, 33, 1, 7], [40, 25, 15, 12, 8]]) expect(toHundred(v).reduce((a, b) => a + b, 0)).toBe(100);
  });
});
