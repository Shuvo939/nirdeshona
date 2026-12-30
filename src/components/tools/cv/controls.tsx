"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Ban, ChevronDown, ChevronLeft, ChevronRight } from "@/components/icons";
import type { CvText } from "@/lib/i18n/cv-studio";
import { cn } from "@/lib/utils";

import { chip, fill } from "../base/parts";

/* What the design panel is made of: one line that scrolls, a fold, one of a few, and a colour. */

/** Many choices in one line: a finger pulls it, on computers arrows appear where there is more. */
export function Strip({ label, children, now, T }: { label: string; children: ReactNode; /** Brought into view when it changes. */ now: string; T: CvText }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const look = () => {
    const el = box.current;
    if (!el) return;
    const next = { left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 };
    setMore((m) => (m.left === next.left && m.right === next.right ? m : next));
  };
  useEffect(() => {
    look();
    const ro = new ResizeObserver(look);
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current!;
    const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [now]);
  const go = (by: number) => box.current!.scrollBy({ left: by * box.current!.clientWidth * 0.7, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-border bg-card text-foreground max-lg:hidden";
  return (
    <div className="relative -mx-4 lg:mx-0">
      {more.left && <button type="button" tabIndex={-1} aria-label={T.design.back} onClick={() => go(-1)} className={cn(arrow, "left-0")}><ChevronLeft className="size-4" /></button>}
      <div ref={box} role="group" aria-label={label} onScroll={look} className={cn("no-scrollbar relative flex gap-1.5 overflow-x-auto px-4 lg:px-0", more.right && "[mask-image:linear-gradient(90deg,#000_calc(100%-3rem),transparent)]", more.left && "[mask-image:linear-gradient(270deg,#000_calc(100%-3rem),transparent)]", more.left && more.right && "[mask-image:linear-gradient(90deg,transparent,#000_3rem,#000_calc(100%-3rem),transparent)]")}>
        {children}
      </div>
      {more.right && <button type="button" tabIndex={-1} aria-label={T.design.more} onClick={() => go(1)} className={cn(arrow, "right-0")}><ChevronRight className="size-4" /></button>}
    </div>
  );
}
export const pill = cn(chip, "shrink-0 whitespace-nowrap rounded-full lg:min-h-8 lg:px-3 lg:text-xs");

export function Group({ title, shut, children }: { title: string; /** Closed at first. */ shut?: boolean; children: ReactNode }) {
  return (
    <details open={!shut} className="group/fold rounded-2xl border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{title}</span>
        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open/fold:rotate-180" />
      </summary>
      <div className="flex flex-col gap-4 border-t border-border p-3">{children}</div>
    </details>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-medium text-muted-foreground lg:text-xs">{label}</p>
      {children}
    </div>
  );
}

/** One of a few. `data`: the name of the attribute that says which (tests and links find it by that). */
export function Choice<V extends string>({ label, value, options, onChange, data }: { label: string; value: V; options: readonly (readonly [V, string])[]; onChange: (v: V) => void; data?: string }) {
  return (
    <Row label={label}>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, name]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} {...(data && { [data]: v })} className={cn(chip, "px-3 lg:min-h-8 lg:px-2.5 lg:text-xs")}>{name}</button>
        ))}
      </div>
    </Row>
  );
}

const DEEP = ["#111827", "#1e3a5f", "#1d4ed8", "#0f766e", "#14532d", "#7f1d1d", "#9f1239", "#7c2d12", "#5b21b6", "#334155"];
const PALE = ["#ffffff", "#f4f4f5", "#fffbeb", "#fef2f2", "#fdf2f8", "#f5f3ff", "#eff6ff", "#ecfeff", "#f0fdf4", "#1e293b"];
/** A row of colours and one's own. Empty: as it was. */
export function Colour({ label, value, first, onChange, pale, T }: { label: string; value: string; /** What it is when nothing is chosen; none: a "no colour" sign. */ first?: string; onChange: (c: string, tag?: string) => void; /** For paper and backgrounds. */ pale?: boolean; T: CvText }) {
  const D = T.design;
  const list = pale ? PALE : DEEP;
  const own = !!value && !list.includes(value);
  const dot = (on: boolean) => cn("grid size-9 shrink-0 place-items-center rounded-full border-2 transition lg:size-8", on ? "border-foreground" : "border-transparent hover:border-border");
  return (
    <Row label={label}>
      <div className="flex flex-wrap gap-x-1 gap-y-1.5">
        <button type="button" aria-pressed={!value} aria-label={`${label}: ${first ? D.same : D.none}`} title={first ? D.same : D.none} onClick={() => onChange("")} className={dot(!value)}>
          {first ? <span className="relative size-6 rounded-full border border-black/15" style={{ background: first }} /> : <Ban className="size-5 text-muted-foreground" />}
        </button>
        {list.filter((c) => c !== first).map((c, i) => (
          <button key={c} type="button" aria-pressed={value === c} aria-label={`${label}: ${fill(D.colorOf, { n: i + 1 })}`} onClick={() => onChange(c)} className={dot(value === c)}>
            <span className="size-6 rounded-full border border-black/15" style={{ background: c }} />
          </button>
        ))}
        <label title={D.any} className={cn(dot(own), "relative cursor-pointer focus-within:ring-2 focus-within:ring-foreground/30")}>
          <span aria-hidden className="size-6 rounded-full border border-black/15" style={{ background: own ? value : "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" }} />
          <input type="color" aria-label={`${label}: ${D.any}`} value={value || first || "#ffffff"} onChange={(e) => onChange(e.target.value, "colour")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
      </div>
    </Row>
  );
}

export function Tick({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium lg:min-h-8">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-4.5 accent-foreground" /> {label}
    </label>
  );
}
