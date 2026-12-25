"use client";

import { useState } from "react";

import { bcd, encodeText } from "@/lib/ict/number";
import { cn } from "@/lib/utils";

import { field, LabFrame, useLabUse } from "./shared";

/** Text → character codes (ASCII/Unicode) in decimal, binary and hex; digits → BCD. */
export function EncodingLab({ text: t0 = "ICT অ" }: { text?: string }) {
  const [text, setText] = useState(t0);
  const [num, setNum] = useState("59");
  const mark = useLabUse();
  const rows = encodeText(text);
  return (
    <LabFrame>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">লেখা (সর্বোচ্চ ২৪ অক্ষর)</span>
        <input value={text} onChange={(e) => (mark(), setText(e.target.value.slice(0, 24)))} className={field} />
      </label>
      <div className="nd-scroll-thin mt-3 overflow-x-auto">
        <table className="w-full min-w-max text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 pr-3">অক্ষর</th>
              <th className="py-1 pr-3">কোড (দশমিক)</th>
              <th className="py-1 pr-3">বাইনারি</th>
              <th className="py-1 pr-3">হেক্সা</th>
              <th className="py-1">কোড</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-border/60">
                <td className="py-1.5 pr-3 font-sans text-lg">{r.ch === " " ? "␠" : r.ch}</td>
                <td className="py-1.5 pr-3">{r.code}</td>
                <td className="py-1.5 pr-3">{r.binary}</td>
                <td className="py-1.5 pr-3">{r.ascii ? r.hex : `U+${r.hex}`}</td>
                <td className={cn("py-1.5 font-sans text-xs font-semibold", r.ascii ? "text-success" : "text-primary")}>{r.ascii ? "ASCII ও Unicode" : "শুধু Unicode"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-[12rem_1fr] sm:items-end">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">দশমিক সংখ্যা → BCD</span>
          <input value={num} onChange={(e) => (mark(), setNum(e.target.value.replace(/\D/g, "").slice(0, 8)))} inputMode="numeric" className={cn(field, "font-mono")} />
        </label>
        <p className="rounded-2xl bg-muted/60 px-3 py-2.5 font-mono text-sm">
          BCD: <b>{bcd(num) || "—"}</b>
          <span className="ml-3 text-muted-foreground">বাইনারি: {num ? Number(num).toString(2) : "—"}</span>
        </p>
      </div>
    </LabFrame>
  );
}
