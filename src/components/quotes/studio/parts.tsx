"use client";

import type { ReactNode } from "react";

import { Check } from "@/components/icons";
import { INKS } from "@/lib/quotes/studio/catalog";
import { cn } from "@/lib/utils";

/** Choices side by side: swept with the thumb on a phone, a grid on a computer. */
export function Row({ label, children, cols = "md:grid-cols-4" }: { label: string; children: ReactNode; cols?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 py-1 md:mx-0 md:grid md:overflow-visible md:px-1", cols)}>
      {children}
    </div>
  );
}

export function Tile({ on, label, onClick, children, className, sub }: { on: boolean; label: string; onClick: () => void; children: ReactNode; className?: string; sub?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("group w-[5.25rem] shrink-0 snap-start text-center md:w-auto", className)}>
      <span className={cn("relative block overflow-hidden rounded-xl border ring-offset-2 ring-offset-card transition", on ? "border-transparent ring-2 ring-foreground" : "border-border group-hover:border-foreground/40")}>
        {children}
        {on && (
          <span className="absolute bottom-1 right-1 grid size-5 place-items-center rounded-full bg-foreground text-background">
            <Check className="size-3.5" />
          </span>
        )}
      </span>
      <span className={cn("mt-1.5 block truncate text-xs leading-5", on ? "font-semibold" : "text-muted-foreground")}>{label}</span>
      {sub && <span className="-mt-0.5 block truncate text-[11px] leading-4 text-muted-foreground">{sub}</span>}
    </button>
  );
}

export const chipClass = (on: boolean) => cn("inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition", on ? "border-transparent bg-primary text-primary-foreground" : "border-border hover:bg-foreground/[0.04]");
export function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onClick} className={chipClass(on)}>
      {children}
    </button>
  );
}
export function Chips({ label, children, wrap }: { label: string; children: ReactNode; wrap?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2 py-0.5", wrap ? "flex-wrap" : "no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0")}>
      {children}
    </div>
  );
}

export function Slide({ label, value, min, max, step = 1, show, onChange }: { label: string; value: number; min: number; max: number; step?: number; show: string; onChange: (v: number) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-foreground" />
      <span className="w-12 shrink-0 text-right tabular-nums">{show}</span>
    </label>
  );
}

/** Colours to choose from; `first`: the choice that is no colour ("matching", "none"). */
export function Colors({ label, value, first, onPick }: { label: string; value: string | null; first: { value: string | null; label: string }; onPick: (v: string | null) => void }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-1">
        <Chip on={value === first.value} onClick={() => onPick(first.value)}>
          {first.label}
        </Chip>
        {INKS.map((c) => (
          <button key={c} type="button" aria-pressed={value === c} aria-label={c} onClick={() => onPick(c)} className={cn("grid size-10 shrink-0 place-items-center rounded-full border border-border ring-offset-2 ring-offset-card", value === c && "ring-2 ring-foreground")} style={{ background: c }}>
            {value === c && <Check className="size-4 mix-blend-difference text-white" />}
          </button>
        ))}
      </div>
    </div>
  );
}
