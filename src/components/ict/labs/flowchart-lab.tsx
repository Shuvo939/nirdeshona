"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { FLOWS, type FBox } from "@/lib/ict/flowcharts";
import { cn } from "@/lib/utils";

import { chip, chipRow, LabFrame, useLabUse } from "./shared";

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

/** Flowchart Lab: the textbook symbols, walked box by box with the student's own input values. */
export function FlowchartLab({ algo: a0 = "largest3" }: { algo?: string }) {
  const [algo, setAlgo] = useState(a0 in FLOWS ? a0 : "largest3");
  const flow = FLOWS[algo];
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(flow.inputs.map((x) => [x.name, x.value])));
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const mark = useLabUse();
  const steps = useMemo(() => flow.run(vals), [flow, vals]);
  const step = steps[Math.min(i, steps.length - 1)];
  const boxes = flow.boxes.map(fit);
  const byId = Object.fromEntries(boxes.map((b) => [b.id, b]));
  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) {
      queueMicrotask(() => setPlaying(false));
      return;
    }
    const id = setTimeout(() => setI((x) => x + 1), 650);
    return () => clearTimeout(id);
  }, [playing, i, steps.length]);
  const choose = (k: string) => {
    setAlgo(k);
    setVals(Object.fromEntries(FLOWS[k].inputs.map((x) => [x.name, x.value])));
    setI(0);
    setPlaying(false);
  };
  const arrow = (a: FBox, b: FBox, label?: string) => {
    const x1 = a.x + BW / 2;
    const y1 = a.y + BH + (a.kind === "decision" ? 6 : 0);
    const x2 = b.x + BW / 2;
    const y2 = b.y - (b.kind === "decision" ? 6 : 0);
    const back = y2 <= y1;
    const d = back ? `M${a.x + BW},${a.y + BH / 2} H${Math.max(a.x, b.x) + BW + 24} V${b.y + BH / 2} H${b.x + BW + 6}` : x1 === x2 ? `M${x1},${y1} V${y2}` : `M${x1},${y1} V${(y1 + y2) / 2} H${x2} V${y2}`;
    return (
      <g key={`${a.id}-${b.id}`}>
        <path d={d} fill="none" className="stroke-muted-foreground" strokeWidth={1.8} markerEnd="url(#fc-arrow)" />
        {label && (
          <text x={back ? Math.max(a.x, b.x) + BW + 28 : (x1 + x2) / 2 + (x1 < x2 ? 10 : x1 > x2 ? -20 : 6)} y={back ? (a.y + b.y) / 2 + BH / 2 : (y1 + y2) / 2 - 2} className="fill-muted-foreground text-[13px] font-bold">
            {label}
          </text>
        )}
      </g>
    );
  };
  return (
    <LabFrame>
      <div className={chipRow}>
        {Object.entries(FLOWS).map(([k, f]) => (
          <button key={k} type="button" onClick={() => choose(k)} className={chip(k === algo)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        {flow.inputs.map((inp) => (
          <label key={inp.name} className="block">
            <span className="mb-1 block font-mono text-xs font-bold text-muted-foreground">{inp.name}</span>
            <input
              type="number"
              value={vals[inp.name]}
              onChange={(e) => (mark(), setVals((v) => ({ ...v, [inp.name]: Number(e.target.value) })), setI(0))}
              className="h-10 w-20 rounded-xl border border-border bg-card px-2 font-mono"
            />
          </label>
        ))}
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setI((x) => Math.max(0, x - 1))} aria-label="আগের ধাপ" className="grid size-10 place-items-center rounded-full bg-muted">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => (mark(), setPlaying((p) => !p))} aria-label="চালাও" className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button type="button" onClick={() => (mark(), setI((x) => Math.min(steps.length - 1, x + 1)))} aria-label="পরের ধাপ" className="grid size-10 place-items-center rounded-full bg-muted">
            <ChevronRight className="size-5" />
          </button>
          <button type="button" onClick={() => setI(0)} aria-label="শুরু থেকে" className="grid size-10 place-items-center rounded-full hover:bg-muted">
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="rounded-2xl bg-muted/40">
          <svg viewBox="0 0 374 452" className="mx-auto w-full max-w-[460px]" role="img" aria-label={flow.label}>
            <defs>
              <marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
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
          <p className="text-xs text-muted-foreground">
            ধাপ {i + 1}/{steps.length}
          </p>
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
        </div>
      </div>
    </LabFrame>
  );
}
