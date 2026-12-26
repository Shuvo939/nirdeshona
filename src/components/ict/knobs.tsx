"use client";

import { useState } from "react";

import { ListChecks } from "@/components/icons";
import type { Knob } from "@/lib/ict/tune";
import { cn } from "@/lib/utils";

type Range = { min: number; max: number; step: number };

/**
 * The values found in a program or page (lib/ict/tune), each with the control that suits it: a slider and a
 * box for a number, a colour box, a list of choices. Turning one changes the code itself.
 */
export function KnobPanel({ knobs, onTurn, onSweep, sweepLabel, dark }: { knobs: Knob[]; onTurn: (k: Knob, v: string | number) => void; /** Try ten values of a number in a row. */ onSweep?: (k: Knob) => void; sweepLabel?: string; dark?: boolean }) {
  // A slider keeps its ends while it moves; they only grow when a value is typed beyond them.
  const [ends, setEnds] = useState<Record<string, Range>>({});
  const grown = knobs.filter((k) => k.kind === "number" && !(ends[k.id] && k.value >= ends[k.id].min && k.value <= ends[k.id].max));
  if (grown.length) setEnds({ ...ends, ...Object.fromEntries(grown.map((k) => { const n = k as Extract<Knob, { kind: "number" }>; return [k.id, { min: Math.min(n.min, n.value), max: Math.max(n.max, n.value), step: n.step }]; })) });
  const box = cn("h-9 rounded-lg border px-2 font-mono text-sm outline-none", dark ? "border-white/10 bg-ide-deep text-white focus:border-white/30" : "border-border bg-card focus:border-foreground/30");
  return (
    <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
      {knobs.map((k) => {
        const e = ends[k.id] ?? k;
        return (
          <li key={k.id} className="flex min-w-0 items-center gap-2 max-sm:flex-wrap max-sm:gap-y-0 max-sm:pb-1">
            <span className="w-28 shrink-0 truncate font-mono text-[13px] font-bold max-sm:w-full" title={k.name}>
              {k.name}
              <span className={cn("text-[10px] font-normal max-sm:ml-2 sm:block", dark ? "text-white/45" : "text-muted-foreground")}>লাইন {k.line}</span>
            </span>
            {k.kind === "number" ? (
              <>
                <input type="range" min={(e as Range).min} max={(e as Range).max} step={(e as Range).step} value={k.value} onChange={(x) => onTurn(k, x.target.value)} aria-label={k.name} className={cn("h-9 w-0 min-w-0 flex-1", dark ? "accent-emerald-500" : "accent-foreground")} />
                <input key={k.raw} defaultValue={k.raw} inputMode="decimal" aria-label={`${k.name}, মান`} onBlur={(x) => x.target.value !== k.raw && (/^-?\d+(\.\d+)?$/.test(x.target.value.trim()) ? onTurn(k, x.target.value.trim()) : (x.target.value = k.raw))} onKeyDown={(x) => x.key === "Enter" && x.currentTarget.blur()} className={cn(box, "w-16 text-center")} />
                {onSweep && (
                  <button type="button" onClick={() => onSweep(k)} aria-label={`${k.name}: ${sweepLabel}`} title={sweepLabel} className={cn("grid size-9 shrink-0 place-items-center rounded-lg", dark ? "text-white/70 hover:bg-white/10" : "hover:bg-muted")}>
                    <ListChecks className="size-4" />
                  </button>
                )}
              </>
            ) : k.kind === "color" ? (
              <>
                <input type="color" value={k.value} onChange={(x) => onTurn(k, x.target.value)} aria-label={k.name} className="h-9 w-14 cursor-pointer rounded-lg bg-transparent" />
                <span className="font-mono text-xs opacity-70">{k.raw}</span>
              </>
            ) : (
              <select value={k.value} onChange={(x) => onTurn(k, x.target.value)} aria-label={k.name} className={cn(box, "min-w-0 flex-1")}>
                {[...new Set([k.value, ...k.options])].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            )}
          </li>
        );
      })}
    </ul>
  );
}
