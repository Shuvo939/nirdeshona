"use client";

import { Check, Copy } from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Shared look for the tools: inputs, panels, segmented choices, result tiles, copy buttons. */
export const field = "h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none transition focus:border-foreground";
export const panel = "rounded-3xl bg-card p-5 shadow-soft sm:p-6";

export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
      {children}
      {hint && <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="nd-scroll-thin flex gap-1 overflow-x-auto rounded-2xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("shrink-0 flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition", value === o.id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ value, label, big }: { value: ReactNode; label: string; big?: boolean }) {
  return (
    <div className="rounded-2xl bg-muted/70 px-3 py-3 text-center">
      <div className={cn("font-display font-bold tabular-nums", big ? "text-3xl sm:text-4xl" : "text-xl")}>{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export function CopyButton({ text, label, done, className }: { text: string; label: string; done: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={() =>
        void navigator.clipboard?.writeText(text).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        })
      }
      className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-40", className)}
    >
      {ok ? <Check className="size-4" /> : <Copy className="size-4" />} {ok ? done : label}
    </button>
  );
}

/** Today's date as YYYY-MM-DD in Dhaka. */
export function todayDhaka(): string {
  return new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
}

/**
 * State that survives a reload: read from localStorage after mount (so server and first client
 * render match), written back on every change. Bad or old data falls back to `initial`.
 */
export function useStored<T>(key: string, initial: T | (() => T), valid: (v: unknown) => boolean = () => true): [T, (v: T | ((old: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(key);
        if (raw !== null) {
          const v = JSON.parse(raw) as unknown;
          if (valid(v)) setValue(v as T);
        }
      } catch {}
      setReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // Written once it has rested a moment; at once when the page or the tool closes before that.
  const due = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!ready) return;
    const write = () => {
      due.current = null;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {}
    };
    due.current = write;
    const id = setTimeout(write, 250);
    return () => clearTimeout(id);
  }, [key, value, ready]);
  useEffect(() => {
    const now = () => due.current?.();
    window.addEventListener("pagehide", now);
    return () => {
      window.removeEventListener("pagehide", now);
      now();
    };
  }, []);
  return [value, setValue, ready];
}
