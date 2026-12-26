"use client";

import { useState } from "react";

import { M } from "@/components/ict/maths-text";
import { gate, GATE_INFO, GATES, type GateKind } from "@/lib/ict/logic";

import { Bit, chip, chipRow, LabFrame, TruthTable, useLabUse } from "./shared";
import { GateShape } from "./gate-shape";

/** One gate at a time: tap the inputs, watch the output and the truth table row light up. */
export function GatesLab({ gate: g0 = "AND" }: { gate?: GateKind }) {
  const [g, setG] = useState<GateKind>(g0);
  const [n, setN] = useState(2);
  const [ins, setIns] = useState([false, false, false]);
  const mark = useLabUse();
  const count = g === "NOT" ? 1 : n;
  const live = ins.slice(0, count);
  const out = gate(g, live);
  const rows = Array.from({ length: 2 ** count }, (_, m) => {
    const bits = Array.from({ length: count }, (_, i) => !!((m >> (count - 1 - i)) & 1));
    return [...bits.map(Number), Number(gate(g, bits))];
  });
  const row = live.reduce((m, b) => m * 2 + Number(b), 0);
  return (
    <LabFrame>
      <div className={chipRow}>
        {GATES.map((k) => (
          <button key={k} type="button" onClick={() => (mark(), setG(k))} className={chip(k === g)}>
            {k}
          </button>
        ))}
        {g !== "NOT" && (
          <span className="ml-auto inline-flex rounded-full bg-muted p-0.5">
            {[2, 3].map((k) => (
              <button key={k} type="button" onClick={() => setN(k)} className={chip(k === n)}>
                {k} ইনপুট
              </button>
            ))}
          </span>
        )}
      </div>
      <div className="mt-4 grid items-center gap-4 sm:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-2">
            {live.map((b, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-4 font-mono text-sm font-bold">{"ABC"[i]}</span>
                <Bit on={b} label={`${"ABC"[i]} = ${b ? 1 : 0}`} onClick={() => (mark(), setIns((x) => x.map((v, j) => (j === i ? !v : v))))} />
              </div>
            ))}
          </div>
          <svg viewBox="0 0 120 80" className="h-24 w-36 text-foreground" aria-hidden>
            <GateShape kind={g} x={15} y={10} w={80} h={60} on={out} />
            <line x1={95} y1={40} x2={118} y2={40} className={out ? "stroke-success" : "stroke-muted-foreground"} strokeWidth={3} />
          </svg>
          <span className={`grid size-12 place-items-center rounded-full font-mono text-xl font-bold ${out ? "bg-success text-background" : "bg-muted text-muted-foreground"}`} aria-live="polite">
            {out ? 1 : 0}
          </span>
        </div>
        <div className="rounded-2xl bg-muted/50 p-3 text-sm">
          <p className="font-bold">
            {GATE_INFO[g].bn} · <M>{GATE_INFO[g].expr}</M>
          </p>
          <p className="mt-1 text-muted-foreground">{GATE_INFO[g].rule}</p>
        </div>
      </div>
      <div className="mt-4">
        <TruthTable head={[..."ABC".slice(0, count).split(""), "Y"]} rows={rows} highlight={row} />
      </div>
    </LabFrame>
  );
}
