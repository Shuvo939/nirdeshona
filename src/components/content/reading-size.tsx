"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

export const READ_STEPS = [0.9, 1, 1.12, 1.25, 1.4] as const;
const STEPS = READ_STEPS;
const KEY = "nd.read-scale";
const CHANGED = "nd:read-scale";

export type ReadingSizeLabels = { title: string; sample: string; sizes: readonly [string, string, string, string, string] };

export function storedReadScale(): number {
  try {
    const v = Number(localStorage.getItem(KEY));
    return STEPS.includes(v as (typeof STEPS)[number]) ? v : 1;
  } catch {
    return 1;
  }
}

/** Set the size from elsewhere (the course settings): remembered, and applied where a reading page is open. */
export function setReadScale(v: number) {
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: v }));
}

/**
 * "Aa" button for long reads: five text sizes, remembered on this device. It sets --read-scale on
 * <html>, which every `.prose-nd` block uses, and clears it when the page is left.
 */
export function ReadingSize({ labels, className }: { labels: ReadingSizeLabels; className?: string }) {
  const [scale, setScale] = useState(1);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const open = at !== null;
  const setOpen = (v: boolean) => {
    if (!v) return setAt(null);
    const r = wrap.current?.getBoundingClientRect();
    if (r) setAt({ top: r.bottom + 6, left: Math.max(8, Math.min(r.right - 272, window.innerWidth - 280)) });
  };
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const v = storedReadScale();
    if (v !== 1) queueMicrotask(() => setScale(v));
    const changed = (e: Event) => setScale((e as CustomEvent<number>).detail);
    window.addEventListener(CHANGED, changed);
    return () => {
      window.removeEventListener(CHANGED, changed);
      document.documentElement.style.removeProperty("--read-scale");
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--read-scale", String(scale));
  }, [scale]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!wrap.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onScroll = () => setAt(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = setReadScale;
  const i = STEPS.indexOf(scale as (typeof STEPS)[number]);

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={labels.title}
        aria-label={labels.title}
        className={cn("inline-flex h-9 items-center gap-0.5 rounded-full px-2.5 font-semibold transition hover:bg-muted", open || scale !== 1 ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        <span className="text-[13px] leading-none">A</span>
        <span className="text-[18px] leading-none">A</span>
      </button>
      {/* Portalled to <body>: the page header is its own stacking context, so the panel would slide under the contents sidebar. */}
      {at &&
        createPortal(
        <div ref={panel} role="dialog" aria-label={labels.title} style={at ?? undefined} className="fixed z-[60] w-[17rem] rounded-2xl border border-border bg-card p-3 shadow-float">
          <p className="mb-2.5 flex items-center justify-between text-sm font-semibold">
            {labels.title}
            <span className="text-xs font-medium text-muted-foreground">{labels.sizes[i < 0 ? 1 : i]}</span>
          </p>
          <div className="grid grid-cols-5 gap-1 rounded-xl bg-muted p-1">
            {STEPS.map((v, n) => (
              <button
                key={v}
                type="button"
                onClick={() => pick(v)}
                aria-pressed={scale === v}
                aria-label={labels.sizes[n]}
                title={labels.sizes[n]}
                className={cn("grid h-10 place-items-center rounded-lg font-semibold leading-none transition", scale === v ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
                style={{ fontSize: `${12 + n * 3}px` }}
              >
                A
              </button>
            ))}
          </div>
          <p className="mt-3 rounded-xl border border-border px-3 py-2 leading-relaxed text-muted-foreground" style={{ fontSize: `${(1.075 * scale).toFixed(3)}rem` }}>
            {labels.sample}
          </p>
        </div>,
          document.body,
        )}
    </div>
  );
}
