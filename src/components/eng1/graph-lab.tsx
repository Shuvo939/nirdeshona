"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { facts, type Chart } from "@/lib/eng1/chart";
import { describe, toHundred } from "@/lib/eng1/describe";
import { formatNumber } from "@/lib/i18n/config";

import { DataChart } from "./data-chart";

/* The graph lab: change a number and the chart changes, and with it the sentences a description needs (lib/eng1/describe.ts). */
const TOPICS = [
  { name: "বছর ধরে", over: true, title: "The Number of Cyclists in a Town", what: "the number of cyclists in a town", x: ["2021", "2022", "2023", "2024", "2025"], start: [200, 260, 300, 420, 500], most: 1000, step: 10 },
  { name: "জিনিস ধরে", over: false, title: "How the Students of a College Come to Class", what: "how the students of a college come to class", x: ["Bus", "Cycle", "Rickshaw", "On foot", "Car"], start: [40, 20, 18, 16, 6], most: 100, step: 1 },
] as const;
const KIND_NAMES = { bar: "Bar chart", line: "Line graph", pie: "Pie chart", table: "Table" } as const;
type S = { topic: number; kind: Chart["kind"]; v: number[] };
const bn = (x: number) => formatNumber(x, "bn");
const EXPERIMENTS: Experiment<S>[] = [
  { title: "Steady rise ভাঙো", ask: "প্রতি বছর বাড়ছে, তাই লেখা আছে **a steady rise**। 2023-এর সংখ্যা কমিয়ে 100 করো। sentence-টি কী হলো?", see: "**steady** চলে গেল, এল **though not in every year**। একটি বছর কমলেই **steady** লেখা যায় না।", set: { topic: 0, kind: "line", v: [200, 260, 300, 420, 500] } },
  { title: "Twice কখন লেখা যায়", ask: "Bus 40, Cycle 20, তাই **twice**। Cycle বাড়িয়ে 30 করো।", see: "আর দ্বিগুণ নয়, তাই এল **ahead of … by 10**। সংখ্যা না মিলিয়ে **twice** লিখলে তথ্য ভুল হয়।", set: { topic: 1, kind: "bar", v: [40, 20, 18, 16, 6] } },
  { title: "Pie কেন সব সময় ১০০", ask: "Pie chart-এ Bus-এর ভাগ বাড়াও। অন্যগুলোর কী হচ্ছে?", see: "একটি বাড়লে বাকিগুলো কমে, কারণ পুরোটা সব সময় ১০০%।", set: { topic: 1, kind: "pie", v: [40, 20, 18, 16, 6] } },
];

export function GraphLab(props: Partial<S>) {
  const bench = useBench<S>({ topic: 0, kind: "line", v: [...TOPICS[props.topic ?? 0].start], ...props });
  const { s, set } = bench;
  const x = TOPICS[s.topic] ?? TOPICS[0];
  const pie = s.kind === "pie";
  const chart: Chart = { kind: s.kind, title: x.title, unit: pie ? "%" : "", label: x.over ? "Year" : "Way", x: [...x.x], series: [{ name: x.over ? "Cyclists" : "Students", values: pie ? toHundred(s.v) : s.v }] };
  const f = facts(chart);
  const lines = describe(chart, x.over, x.what);
  const reading: Reading = [["সবচেয়ে বেশি", `${f.most} (${f.mostValue})`], ["সবচেয়ে কম", `${f.least} (${f.leastValue})`]];
  return (
    <Bench lab="graph" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>তথ্য ও ছবি</span>
          <div className={chipRow} role="group" aria-label="তথ্য ও ছবি">
            {TOPICS.map((t, k) => <button key={t.name} type="button" aria-pressed={k === s.topic} onClick={() => set({ topic: k, v: [...t.start], kind: t.over && pie ? "line" : !t.over && s.kind === "line" ? "bar" : s.kind })} className={chip(k === s.topic)}>{t.name}</button>)}
            <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden />
            {/* A line joins moments in time; a pie shows the parts of a whole. */}
            {(x.over ? (["line", "bar", "table"] as const) : (["bar", "pie", "table"] as const)).map((k) => <button key={k} type="button" aria-pressed={k === s.kind} onClick={() => set({ kind: k })} className={chip(k === s.kind)}>{KIND_NAMES[k]}</button>)}
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <DataChart {...chart} />
            <div className="flex flex-col gap-2.5">
              {x.x.map((name, k) => (
                <label key={name} className="grid grid-cols-[5.5rem_1fr_5rem] items-center gap-3 text-sm">
                  <b lang="en">{name}</b>
                  <input type="range" min={0} max={x.most} step={x.step} value={s.v[k]} onChange={(e) => set({ v: s.v.map((y, j) => (j === k ? Number(e.target.value) : y)) })} className="w-full accent-foreground" aria-label={name} />
                  <input type="number" inputMode="numeric" min={0} max={x.most} value={s.v[k]} onChange={(e) => set({ v: s.v.map((y, j) => (j === k ? Math.min(x.most, Math.max(0, Math.round(Number(e.target.value) || 0))) : y)) })} className="h-9 w-full rounded-xl border border-border bg-background px-2 text-right text-[16px] tabular-nums outline-none focus:border-foreground/40" aria-label={`${name}, সংখ্যা লিখে`} />
                </label>
              ))}
            </div>
            {pie && <p className="text-sm text-muted-foreground">তোমার সংখ্যাগুলো ভাগ করে ১০০% করা হয়েছে, কারণ pie সব সময় পুরোটা দেখায়।</p>}
          </div>
          <div className="rounded-2xl border border-border p-4 md:self-start">
            <h4 className="font-bold">বর্ণনায় যা লিখবে</h4>
            <ol className="mt-2 flex flex-col divide-y divide-border" aria-live="polite">
              {lines.map((l) => (
                <li key={l.part} className="py-2.5">
                  <span className="block text-sm text-muted-foreground">{l.part}</span>
                  <span lang="en" className="text-[15px] leading-relaxed">{l.t.split(/(\d+(?:[.,]\d+)*%?)/).map((p, k) => (k % 2 ? <b key={k}>{p}</b> : p))}</span>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-sm text-muted-foreground">এই {bn(lines.length)}টি কথা জোড়া দিয়ে নিজের ভাষায় লিখলে বোর্ডের বর্ণনার কাঠামো দাঁড়িয়ে যায়।</p>
          </div>
        </div>
      </div>
    </Bench>
  );
}
