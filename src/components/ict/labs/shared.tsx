"use client";

import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { noteActivity } from "../runner";

/** Counts the first use of a lab on this page for the student's dashboard. */
export function useLabUse() {
  const used = useRef(false);
  return () => {
    if (used.current) return;
    used.current = true;
    noteActivity("lab");
  };
}

export const field = "h-11 w-full rounded-2xl border border-border bg-card px-3 text-[15px] outline-none focus:border-foreground/30";
/** A one-line row of choices: it scrolls sideways on a phone instead of wrapping into a jumble. */
export const chipRow = "-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
export const chip = (on: boolean) => cn("shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95", on ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70");

export function LabFrame({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5", className)}>
      {title && <h3 className="mb-3 text-base font-bold">{title}</h3>}
      {children}
    </section>
  );
}

export function Bit({ on, onClick, label }: { on: boolean; onClick?: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      className={cn("grid size-11 place-items-center rounded-xl font-mono text-lg font-bold transition active:scale-95", on ? "bg-success text-background" : "bg-muted text-muted-foreground")}
    >
      {on ? 1 : 0}
    </button>
  );
}

export function TruthTable({ head, rows, highlight, bad, onRow }: { head: string[]; rows: (string | number)[][]; highlight?: number; /** Rows to mark red. */ bad?: number[]; onRow?: (i: number) => void }) {
  return (
    <div className="nd-scroll-thin overflow-x-auto">
      <table className="w-full min-w-max border-separate border-spacing-0 text-center font-mono text-sm">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className="border-b border-border px-3 py-1.5 font-sans text-xs font-bold text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} onClick={onRow && (() => onRow(i))} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow && ((e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRow(i)))} className={cn(onRow && "cursor-pointer hover:bg-muted/60", bad?.includes(i) && "bg-danger-soft", i === highlight && "bg-warning-soft")}>
              {r.map((c, j) => (
                <td key={j} className={cn("border-b border-border/60 px-3 py-1", String(c) === "1" && "font-bold")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
