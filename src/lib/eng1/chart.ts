/*
 * A chart of question 10 as its numbers. Everything about it comes from here: the drawing (components/eng1/data-chart.tsx), its table,
 * and what a description must say. No chart is ever a picture.
 */
export type Chart = {
  kind: "bar" | "line" | "pie" | "table";
  title: string;
  /** The unit after every number: "%" or "". */
  unit: string;
  /** What the rows are, as the table's first heading ("Year"). */
  label?: string;
  x: string[];
  series: { name: string; values: number[] }[];
};

/** The top of the axis: a round number that divides into four round steps. */
export function top(c: Chart): number {
  const most = Math.max(...c.series.flatMap((s) => s.values));
  for (let p = 1; ; p *= 10) for (const k of [4, 8, 10, 12, 16, 20, 24, 32]) if (k * p >= most * 1.05 && (k * p) % 4 === 0) return k * p;
}

export type Facts = { most: string; mostValue: number; least: string; leastValue: number; first: number; last: number; way: "up" | "down" | "same" | "mixed" };
/** What a good description cannot leave out, for one row of numbers. */
export function facts(c: Chart, k = 0): Facts {
  const v = c.series[k].values;
  const [hi, lo] = [v.indexOf(Math.max(...v)), v.indexOf(Math.min(...v))];
  const steps = v.slice(1).map((x, i) => Math.sign(x - v[i]));
  const way = steps.every((s) => s === 0) ? "same" : steps.every((s) => s >= 0) ? "up" : steps.every((s) => s <= 0) ? "down" : "mixed";
  return { most: c.x[hi], mostValue: v[hi], least: c.x[lo], leastValue: v[lo], first: v[0], last: v.at(-1)!, way };
}
/** What is wrong with a chart's numbers, if anything: a part missing, or a pie that is not a whole. */
export function faults(c: Chart): string[] {
  const out: string[] = [];
  for (const s of c.series) if (s.values.length !== c.x.length) out.push(`${s.name}: ${s.values.length} values for ${c.x.length} names`);
  if (new Set(c.x).size !== c.x.length) out.push("a name twice");
  if (c.series.some((s) => s.values.some((v) => !Number.isFinite(v) || v < 0))) out.push("a bad number");
  if (c.kind === "pie" && (c.series.length !== 1 || c.x.length > 8 || (c.unit === "%" && Math.abs(c.series[0].values.reduce((a, b) => a + b, 0) - 100) > 0.01))) out.push("not a whole pie");
  if (c.series.length > 3) out.push("too many rows");
  return out;
}
/** Numbers in a text: "48%", "1,200", "20.5". */
export const numbersIn = (text: string): number[] => (text.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((x) => Number(x.replaceAll(",", "")));
