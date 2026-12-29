"use client";

import { useId, useMemo } from "react";

import { FLOWS, type FBox } from "@/lib/ict/flowcharts";
import { cn } from "@/lib/utils";

import { Bench, label, PlayerBar, Seg, useBench, usePlayer, type Experiment } from "@/components/course-kit/bench";

const BW = 108;
const BH = 42;
/** The flows are drawn on a 480-wide grid; the columns are pulled together so the chart fits a phone. */
const fit = (b: FBox): FBox => ({ ...b, x: (b.x - 20) * 0.8 + 12 });

function Shape({ b, on }: { b: FBox; on: boolean }) {
  const cls = cn("stroke-2", on ? "fill-warning-soft stroke-warning" : "fill-card stroke-foreground");
  const { x, y } = b;
  if (b.kind === "start" || b.kind === "end") return <rect x={x} y={y} width={BW} height={BH} rx={21} className={cls} />;
  if (b.kind === "io") return <path d={`M${x + 14},${y} H${x + BW} L${x + BW - 14},${y + BH} H${x} Z`} className={cls} />;
  if (b.kind === "decision") return <path d={`M${x + BW / 2},${y - 6} L${x + BW + 6},${y + BH / 2} L${x + BW / 2},${y + BH + 6} L${x - 6},${y + BH / 2} Z`} className={cls} />;
  return <rect x={x} y={y} width={BW} height={BH} rx={6} className={cls} />;
}

type S = { algo: string; vals: Record<string, number> };
const start = (k: string): S => ({ algo: k, vals: Object.fromEntries(FLOWS[k].inputs.map((x) => [x.name, x.value])) });
const EXPERIMENTS: Experiment<S>[] = [
  { title: "দুটি সমান হলে", ask: "A = 9, B = 9, C = 4। A > B প্রশ্নের উত্তর কী হবে? চালিয়ে দেখো কোন পথে যায়।", see: "9 > 9 মিথ্যা, তাই ‘না’ পথে গিয়ে B-কে বড় বলে। মান সমান বলে উত্তর ঠিকই থাকে। শর্ত লেখার সময় সমান হলে কী হবে, সব সময় ভাবতে হয়।", set: { algo: "largest3", vals: { A: 9, B: 9, C: 4 } } },
  { title: "ঋণাত্মক সংখ্যা", ask: "তিনটিই ঋণাত্মক: −5, −2, −9। ঠিক উত্তর আসবে?", see: "আসে −2। তুলনা ঋণাত্মকেও ঠিক কাজ করে। কিন্তু কেউ যদি শুরুতে ‘বড় = 0’ ধরত, উত্তর ভুল হয়ে 0 আসত।", set: { algo: "largest3", vals: { A: -5, B: -2, C: -9 } } },
  { title: "কত ধাপ লাগে", ask: "গসাগু বের করতে ধাপ গোনো: আগে 48 ও 36, পরে 1000 ও 1। কোনটিতে বেশি?", see: "সংখ্যা বড় হলেই ধাপ বেশি হয় না, ভাগশেষ কত দ্রুত ০ হয় তার ওপর নির্ভর করে। 1000 ও 1-এ একবারেই ভাগশেষ ০।", set: { algo: "gcd", vals: { a: 48, b: 36 } } },
];

/** Flowchart Lab: the textbook symbols, walked box by box with the student's own input values. */
export function FlowchartLab({ algo: a0 = "largest3" }: { algo?: string }) {
  const tip = useId();
  const bench = useBench<S>(start(a0 in FLOWS ? a0 : "largest3"));
  const { algo } = bench.s;
  const set = bench.set;
  const flow = FLOWS[algo];
  const vals = bench.s.vals;
  const steps = useMemo(() => flow.run(vals), [flow, vals]);
  const p = usePlayer(steps.length, `${algo}|${JSON.stringify(vals)}`);
  const i = p.i;
  const step = steps[i];
  const boxes = flow.boxes.map(fit);
  const byId = Object.fromEntries(boxes.map((b) => [b.id, b]));
  // The arrows already walked, so the path taken stays visible.
  const walked = new Set(steps.slice(0, i + 1).map((s, k) => (k ? `${steps[k - 1].box}-${s.box}` : "")));
  const names = [...new Set(steps.flatMap((s) => Object.keys(s.vars)))];
  const table = steps.map((s, k) => ({ k, s })).filter(({ k, s }) => k === 0 || JSON.stringify(s.vars) !== JSON.stringify(steps[k - 1].vars) || s.out);
  const last = steps.map((s) => s.out).filter(Boolean).at(-1) ?? "";
  const arrow = (a: FBox, b: FBox, label?: string) => {
    const x1 = a.x + BW / 2;
    const y1 = a.y + BH + (a.kind === "decision" ? 6 : 0);
    const x2 = b.x + BW / 2;
    const y2 = b.y - (b.kind === "decision" ? 6 : 0);
    const back = y2 <= y1;
    const d = back ? `M${a.x + BW},${a.y + BH / 2} H${Math.max(a.x, b.x) + BW + 24} V${b.y + BH / 2} H${b.x + BW + 6}` : x1 === x2 ? `M${x1},${y1} V${y2}` : `M${x1},${y1} V${(y1 + y2) / 2} H${x2} V${y2}`;
    return (
      <g key={`${a.id}-${b.id}`}>
        <path d={d} fill="none" className={walked.has(`${a.id}-${b.id}`) ? "stroke-warning" : "stroke-muted-foreground"} strokeWidth={walked.has(`${a.id}-${b.id}`) ? 3.2 : 1.8} markerEnd={`url(#${tip})`} />
        {label && (
          <text x={back ? Math.max(a.x, b.x) + BW + 28 : (x1 + x2) / 2 + (x1 < x2 ? 10 : x1 > x2 ? -20 : 6)} y={back ? (a.y + b.y) / 2 + BH / 2 : (y1 + y2) / 2 - 2} className="fill-muted-foreground text-[13px] font-bold">
            {label}
          </text>
        )}
      </g>
    );
  };
  return (
    <Bench lab="flowchart" bench={bench} experiments={EXPERIMENTS} reading={[...Object.entries(vals), ["ধাপ", steps.length], ["ফল", last]]}>
      <Seg value={algo} options={Object.entries(FLOWS).map(([k, f]) => [k, f.label] as const)} onChange={(k) => set(start(k))} />
      <div className="mt-3 flex flex-wrap items-end gap-2">
        {flow.inputs.map((inp) => (
          <label key={inp.name} className="block">
            <span className="mb-1 block font-mono text-xs font-bold text-muted-foreground">{inp.name}</span>
            <input type="number" value={vals[inp.name] ?? 0} onChange={(e) => set({ vals: { ...vals, [inp.name]: Math.max(-9999, Math.min(9999, Number(e.target.value) || 0)) } })} className="h-10 w-24 rounded-xl border border-border bg-card px-2 font-mono" />
          </label>
        ))}
      </div>
      <div className="mt-3">
        <PlayerBar p={p} />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="rounded-2xl bg-muted/40">
          <svg viewBox="0 0 374 452" className="mx-auto w-full max-w-[460px]" role="img" aria-label={flow.label}>
            <defs>
              <marker id={tip} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" className="fill-muted-foreground" />
              </marker>
            </defs>
            {boxes.flatMap((b) => [b.next && arrow(b, byId[b.next]), b.yes && arrow(b, byId[b.yes], "হ্যাঁ"), b.no && arrow(b, byId[b.no], "না")])}
            {boxes.map((b) => (
              <g key={b.id}>
                <Shape b={b} on={step.box === b.id} />
                {(b.kind === "process" ? b.text.split(", ") : [b.text]).map((t, k, all) => (
                  <text key={k} x={b.x + BW / 2} y={b.y + BH / 2 + 5 + (k - (all.length - 1) / 2) * 17} textAnchor="middle" className="fill-foreground text-[13px] font-semibold">
                    {t}
                  </text>
                ))}
              </g>
            ))}
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <div className="rounded-2xl bg-muted/60 p-3">
            <p className="mb-1 text-xs font-bold text-muted-foreground">চলকের মান</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 font-mono text-sm">
              {Object.entries(step.vars).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-bold">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          {steps
            .slice(0, i + 1)
            .filter((s) => s.out)
            .map((s, k) => (
              <p key={k} className="rounded-2xl bg-foreground px-3 py-2 font-mono text-sm text-background">
                {s.out}
              </p>
            ))}
          <div>
            <p className={label}>ট্রেস টেবিল</p>
            <div className="nd-scroll-thin max-h-64 overflow-auto rounded-2xl border border-border">
              <table className="w-full text-center font-mono text-sm">
                <thead className="sticky top-0 bg-card text-xs">
                  <tr>
                    <th className="px-2 py-1 font-sans text-muted-foreground">ধাপ</th>
                    {names.map((n) => <th key={n} className="px-2 py-1">{n}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {table.map(({ k, s }) => (
                    <tr key={k} tabIndex={0} onClick={() => p.go(k)} onKeyDown={(e) => e.key === "Enter" && p.go(k)} className={cn("cursor-pointer border-t border-border/60 hover:bg-muted/50", k > i && "text-muted-foreground/50", k === i && "bg-warning-soft")}>
                      <td className="px-2 py-1 text-muted-foreground">{k + 1}</td>
                      {names.map((n) => <td key={n} className="px-2 py-1">{s.vars[n] ?? ""}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Bench>
  );
}
