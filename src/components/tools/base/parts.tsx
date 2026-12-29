"use client";

import { startTransition, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

/* Small parts every panel of the studio uses. */
/** 16px on phones: smaller letters make the iPhone zoom in on every field. */
export const field = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground outline-none transition focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10 lg:py-2 lg:text-sm";
export const iconBtn = "grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-35 lg:size-9";
export const softBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-50 lg:h-10";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 text-sm font-medium text-muted-foreground lg:text-xs", className)}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal leading-relaxed">{hint}</span>}
    </label>
  );
}
/**
 * The letter shows at once; the document, its advice and its pages follow when there is time, so typing keeps
 * up on a slow phone.
 */
function useTyped<E extends HTMLInputElement | HTMLTextAreaElement>({ value, onChange }: { value?: InputHTMLAttributes<E>["value"]; onChange?: (e: ChangeEvent<E>) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  if (value === undefined || !onChange) return { value, onChange };
  return {
    value: typed ?? value,
    onChange: (e: ChangeEvent<E>) => {
      setTyped(e.target.value);
      startTransition(() => {
        onChange(e);
        setTyped(null);
      });
    },
  };
}
export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} {...useTyped(p)} className={cn(field, className)} />;
}
/** Grows with what is written in it. */
export function Area({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} {...useTyped(p)} className={cn(field, "field-sizing-content min-h-24 leading-relaxed", className)} />;
}

export const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** One of a few, side by side. */
export const chip = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border px-3.5 text-sm font-medium transition hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background lg:min-h-9";

export function Slider({ label, value, range, step = 1, rest = 0, shown, onChange, reset }: { label: string; value: number; range: readonly [number, number]; step?: number; /** Where it stands when nothing is changed. */ rest?: number; shown: string; onChange: (n: number) => void; reset: string }) {
  return (
    <label className="block">
      <span className="mb-1 flex min-h-8 items-center gap-2 text-sm font-semibold">
        {label} <span className="font-normal tabular-nums text-muted-foreground">{shown}</span>
        {value !== rest && <button type="button" onClick={() => onChange(rest)} className="ml-auto h-8 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{reset}</button>}
      </span>
      <input type="range" min={range[0]} max={range[1]} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(+e.target.value)} className="h-8 w-full accent-foreground" />
    </label>
  );
}
