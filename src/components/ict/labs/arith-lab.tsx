"use client";

import { useState } from "react";

import { binaryAdd, binarySubtract, complements } from "@/lib/ict/number";
import { cn } from "@/lib/utils";

import { chip, field, LabFrame, useLabUse } from "./shared";

/** Binary addition with carries, 1's/2's complement and subtraction by 2's complement. */
export function ArithLab() {
  const [a, setA] = useState("1011");
  const [b, setB] = useState("0110");
  const [op, setOp] = useState<"add" | "sub" | "comp">("add");
  const mark = useLabUse();
  const clean = (s: string) => s.replace(/[^01]/g, "").slice(0, 8);
  const ok = a.length > 0 && b.length > 0;
  const add = ok ? binaryAdd(a, b) : null;
  const sub = ok ? binarySubtract(a, b, 8) : null;
  const comp = a ? complements(a, 8) : null;
  const w = Math.max(a.length, b.length) + 1;
  const pad = (s: string) => s.padStart(w, " ");

  return (
    <LabFrame>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(
          [
            ["add", "যোগ"],
            ["sub", "বিয়োগ (২-এর পরিপূরক)"],
            ["comp", "পরিপূরক"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" onClick={() => (mark(), setOp(k))} className={chip(op === k)}>
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">A (বাইনারি, ৮ বিট পর্যন্ত)</span>
          <input value={a} onChange={(e) => (mark(), setA(clean(e.target.value)))} inputMode="numeric" className={cn(field, "font-mono text-lg")} />
        </label>
        {op !== "comp" && (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-muted-foreground">B</span>
            <input value={b} onChange={(e) => (mark(), setB(clean(e.target.value)))} inputMode="numeric" className={cn(field, "font-mono text-lg")} />
          </label>
        )}
      </div>
      {op === "add" && add && (
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-muted/60 p-4 font-mono text-lg leading-8">
          <span className="text-sm text-warning">{pad(add.carries.replace(/0/g, " "))} ← ক্যারি</span>
          {"\n"}
          {pad(a)} = {parseInt(a, 2)}
          {"\n"}+{pad(b).slice(1)} = {parseInt(b, 2)}
          {"\n"}
          {"─".repeat(w + 1)}
          {"\n"}
          <b>{pad(add.result)}</b> = {parseInt(add.result, 2)}
        </pre>
      )}
      {op === "sub" && sub && (
        <div className="mt-4 flex flex-col gap-2">
          {sub.steps.map((s, i) => (
            <p key={i} className="rounded-xl bg-muted/50 px-3 py-2 text-sm">
              {i + 1}. {s.text}
              <span className="mt-0.5 block font-mono font-semibold">{s.detail}</span>
            </p>
          ))}
          <p className="rounded-xl bg-foreground px-3 py-2 text-sm text-background">
            A − B = {parseInt(a, 2)} − {parseInt(b, 2)} = <b>{parseInt(a, 2) - parseInt(b, 2)}</b> → ৮ বিটে <span className="font-mono font-bold">{sub.result}</span>
          </p>
        </div>
      )}
      {op === "comp" && comp && (
        <dl className="mt-4 grid gap-2 font-mono sm:grid-cols-3">
          {(
            [
              ["৮ বিটে", comp.padded],
              ["১-এর পরিপূরক (উল্টে)", comp.ones],
              ["২-এর পরিপূরক (+1)", comp.twos],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-muted/60 p-3">
              <dt className="font-sans text-xs font-semibold text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 text-lg font-bold tracking-wider">{v}</dd>
            </div>
          ))}
          <p className="font-sans text-sm text-muted-foreground sm:col-span-3">
            {parseInt(a, 2)} এর ঋণাত্মক রূপ −{parseInt(a, 2)} ৮ বিটে <b className="font-mono">{comp.twos}</b> হিসেবে রাখা হয়।
          </p>
        </dl>
      )}
    </LabFrame>
  );
}
