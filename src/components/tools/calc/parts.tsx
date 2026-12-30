"use client";

import type { ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Copy } from "@/components/icons";
import type { CalcText } from "@/lib/i18n/calc-studio";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { groupAmount, toLatinDigits } from "@/lib/tools/amount-words";
import { showNumber } from "@/lib/tools/calc/ask";
import { cn } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { softBtn } from "../base/parts";
import { card, cell } from "../results/frame";

export type Props = { locale: Locale; L: CalcText };

/** What was typed, as a number: Bangla digits and commas are fine. */
export const val = (s: string): number | null => {
  const t = toLatinDigits(s).replace(/[,\s৳%]/g, "");
  return /^(?:\d+\.?\d*|\.\d+)$/.test(t) && Number(t) < 1e15 ? Number(t) : null;
};
export const numbers = (locale: Locale) => ({
  n: (v: number, d = 2) => showNumber(v, locale, d),
  tk: (v: number) => `${v < 0 ? "−" : ""}৳${groupAmount(Math.abs(v), locale)}`,
  /** Without commas: years, days. */
  bare: (v: number) => formatNumber(v, locale),
});

/** A number to fill in, its unit at the end of the box. */
export function Num({ label, value, onChange, unit, hint, name, placeholder, className }: { label: string; value: string; onChange: (v: string) => void; unit?: ReactNode; hint?: string; name: string; placeholder?: string; className?: string }) {
  const bad = !!value.trim() && val(value) === null;
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5 text-sm font-semibold", className)}>
      {label}
      <span className="flex items-center rounded-xl border border-border bg-background transition focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10">
        <input data-in={name} inputMode="decimal" autoComplete="off" value={value} maxLength={18} placeholder={placeholder} aria-invalid={bad || undefined} onChange={(e) => onChange(e.target.value)} className={cn("h-12 w-full min-w-0 bg-transparent px-3 text-lg font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground lg:h-11 lg:text-base", bad && "text-danger")} />
        {unit && <span className="shrink-0 pr-3 text-sm font-medium text-muted-foreground">{unit}</span>}
      </span>
      {hint && <span className="text-xs font-normal leading-relaxed text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const copyText = (text: string, L: CalcText) => void navigator.clipboard.writeText(text).then(() => toast(L.copied), () => toast(L.failed));

export type Result = { label: string; value: string; bad?: boolean; lines?: [string, string][]; steps?: string[] };
/** The answer: big, its details under it, and how it was worked out. */
export function Answer({ r, L, children }: { r: Result | null; L: CalcText; children?: ReactNode }) {
  return (
    <section data-result className={cn(card, "p-5")} aria-live="polite">
      {r ? (
        <>
          <p className="text-sm font-medium text-muted-foreground">{r.label}</p>
          <p data-value className={cn("break-words font-display text-4xl font-bold leading-tight tabular-nums", r.bad && "text-danger")}>{r.value}</p>
          {!!r.lines?.length && (
            <dl className="mt-3 flex flex-col text-sm">
              {r.lines.map(([a, b]) => (
                <div key={a} className="flex justify-between gap-3 border-t border-border py-2"><dt className="text-muted-foreground">{a}</dt><dd className="text-right font-semibold tabular-nums">{b}</dd></div>
              ))}
            </dl>
          )}
          {!!r.steps?.length && (
            <div className="mt-2 rounded-2xl bg-muted/60 p-3 text-sm">
              <p className="font-semibold">{L.steps}</p>
              <ol className="mt-1 flex flex-col gap-0.5 tabular-nums">{r.steps.map((s, i) => <li key={i} className="break-words">{s}</li>)}</ol>
            </div>
          )}
        </>
      ) : (
        <p className="py-3 text-sm leading-relaxed text-muted-foreground">{L.empty}</p>
      )}
      {children}
    </section>
  );
}
const resultText = (r: Result) => [`${r.label}: ${r.value}`, ...(r.lines ?? []).map(([a, b]) => `${a}: ${b}`)].join("\n");

/** What is filled in at the left, the answer beside it; phones have the answer in a bar that stays in sight. */
export function Frame({ L, choices, children, result, aside, wide, ready = true, copy }: { L: CalcText; choices?: ReactNode; children: ReactNode; result: Result | null; aside?: ReactNode; /** Under both columns. */ wide?: ReactNode; ready?: boolean; /** Other words to copy than the answer and its lines. */ copy?: string }) {
  const text = result && (copy ?? resultText(result));
  return (
    <div data-calc data-ready={ready || undefined}>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {choices && <div className={cn(card, "nd-scroll-thin overflow-x-auto p-2")}>{choices}</div>}
          {children}
        </div>
        <aside className="mt-4 flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:mt-0">
          <Answer r={result} L={L} />
          {aside}
          <button type="button" disabled={!text} onClick={() => copyText(text!, L)} className={cn(softBtn, "bg-card max-lg:hidden")}><Copy className="size-4" /> {L.copy}</button>
        </aside>
      </div>
      {wide && <div className="mt-4">{wide}</div>}
      <StudioFoot label={L.copy}>
        <p className="flex h-15 min-w-0 flex-col justify-center px-4">
          <span className="truncate text-xs text-muted-foreground">{result?.label ?? " "}</span>
          <span className={cn("truncate text-xl font-bold leading-tight tabular-nums", result?.bad && "text-danger")}>{result?.value ?? "—"}</span>
        </p>
        <button type="button" disabled={!text} onClick={() => copyText(text!, L)} className={footBtn}><Copy className="size-5" /> {L.copy}</button>
      </StudioFoot>
    </div>
  );
}
export const grid = cn(card, "grid gap-4 p-4 sm:grid-cols-2 sm:p-5");
export const note = "px-1 text-xs leading-relaxed text-muted-foreground";
export { card, cell };
export { Pick } from "../results/frame";
