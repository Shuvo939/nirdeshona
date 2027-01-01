import { facts, type Chart } from "./chart";

/*
 * What a description of a chart says, from its numbers alone: the graph lab shows how a sentence follows a number that is changed.
 * Pure; safe for the browser.
 */
export type Line = { part: "কী দেখায়" | "মোটের ওপর" | "সবচেয়ে বেশি ও কম" | "তুলনা" | "শেষ কথা"; t: string };

const times = (a: number, b: number): string => {
  if (!b) return "";
  const r = a / b;
  const near = (x: number) => Math.abs(r - x) < 0.02;
  if (near(1)) return "the same as";
  if (near(2)) return "twice";
  if (near(3)) return "three times";
  if (r > 2) return "more than twice";
  if (r > 1.8) return "almost twice";
  return "";
};

/** `what`: what is counted, as a sentence says it. `over`: the names are years, so the sentences speak of change; otherwise they compare things. */
export function describe(c: Chart, over: boolean, what: string): Line[] {
  const f = facts(c);
  const u = c.unit;
  const v = c.series[0].values;
  const has = (x: number) => `${x}${u}`;
  const out: Line[] = [{ part: "কী দেখায়", t: `The ${c.kind === "pie" ? "pie chart" : c.kind === "table" ? "table" : "graph"} shows ${what}.` }];
  const flat = f.mostValue === f.leastValue;
  if (flat) return [...out, { part: "মোটের ওপর", t: over ? `The figure stayed the same, at ${has(f.first)}, all through the period.` : `All of them have the same figure, ${has(f.first)}.` }];
  const first = c.x[0];
  const last = c.x.at(-1)!;
  if (over) {
    const gap = Math.abs(f.last - f.first);
    out.push({
      part: "মোটের ওপর",
      t: f.way === "up" ? `Overall, there was a steady rise from ${first} to ${last}.`
        : f.way === "down" ? `Overall, there was a steady fall from ${first} to ${last}.`
        : gap === 0 ? `Overall, the figure went up and down but ended where it began.`
        : `Overall, the figure ${f.last > f.first ? "rose" : "fell"}, though not in every year.`,
    });
  } else out.push({ part: "মোটের ওপর", t: `Overall, ${f.most} stands at the top and ${f.least} at the bottom.` });
  const tie = (x: number) => v.filter((y) => y === x).length > 1;
  out.push({ part: "সবচেয়ে বেশি ও কম", t: `The highest figure is ${has(f.mostValue)}${tie(f.mostValue) ? "" : over ? `, in ${f.most}` : `, for ${f.most}`}, and the lowest is ${has(f.leastValue)}${tie(f.leastValue) ? "" : over ? `, in ${f.least}` : `, for ${f.least}`}.` });
  if (over) {
    const jump = v.slice(1).map((x, i) => x - v[i]);
    const k = jump.reduce((b, x, i) => (Math.abs(x) > Math.abs(jump[b]) ? i : b), 0);
    out.push({ part: "তুলনা", t: `The biggest change came between ${c.x[k]} and ${c.x[k + 1]}, when it ${jump[k] > 0 ? "rose" : "fell"} from ${has(v[k])} to ${has(v[k + 1])}.` });
    const way = times(f.last, f.first);
    out.push({ part: "শেষ কথা", t: f.last === f.first ? `In short, the figure in ${last} was the same as in ${first}.` : `In short, it ${f.last > f.first ? "went up" : "came down"} from ${has(f.first)} to ${has(f.last)}${way && way !== "the same as" ? `, which is ${way} the figure of ${first}` : ""}.` });
  } else {
    const order = [...v.keys()].sort((a, b) => v[b] - v[a]);
    const [a, b] = order;
    const way = times(v[a], v[b]);
    out.push({
      part: "তুলনা",
      t: v[a] === v[b] ? `${c.x[a]} and ${c.x[b]} share the first place with ${has(v[a])} each.`
        : way ? `The figure for ${c.x[a]} is ${way === "twice" || way.endsWith("twice") ? `${way} that of` : way === "three times" ? "three times that of" : "the same as that of"} ${c.x[b]}.`
        : `${c.x[a]} is ahead of ${c.x[b]} by ${has(Math.round((v[a] - v[b]) * 10) / 10)}.`,
    });
    out.push({ part: "শেষ কথা", t: `In short, ${f.most} comes first and ${f.least} comes last.` });
  }
  return out;
}

/** Whole numbers that add up to 100, in the proportion given: a pie is always whole. */
export function toHundred(v: number[]): number[] {
  const sum = v.reduce((a, b) => a + b, 0);
  if (!sum) return v.map((_, i) => Math.floor(100 / v.length) + (i < 100 % v.length ? 1 : 0));
  const raw = v.map((x) => (x * 100) / sum);
  const out = raw.map(Math.floor);
  const left = 100 - out.reduce((a, b) => a + b, 0);
  for (const i of [...raw.keys()].sort((a, b) => raw[b] - out[b] - (raw[a] - out[a])).slice(0, left)) out[i]++;
  return out;
}
