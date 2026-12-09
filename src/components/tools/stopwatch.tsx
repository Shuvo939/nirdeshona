"use client";

import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

const pad = (v: number) => String(v).padStart(2, "0");
function clock(ms: number, tenths = true) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const body = `${h ? `${pad(h)}:` : ""}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return tenths ? `${body}.${Math.floor((ms % 1000) / 100)}` : body;
}

const btn = "inline-flex h-12 min-w-28 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition disabled:opacity-40";

/** Runs from a wall-clock start time, so a hidden tab or a slow phone doesn't lose time. */
function useTicker(running: boolean): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);
  return now;
}

function Stopwatch({ t, locale }: { t: Dict["tools"]; locale: Locale }) {
  const [base, setBase] = useState(0); // ms banked before the current run
  const [since, setSince] = useState<number | null>(null);
  const [laps, setLaps] = useState<number[]>([]);
  const now = useTicker(since !== null);
  const elapsed = base + (since !== null ? Math.max(0, now - since) : 0);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="font-display text-6xl font-bold tabular-nums sm:text-7xl" aria-live="off">
        {clock(elapsed)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {since === null ? (
          <button type="button" onClick={() => setSince(Date.now())} className={cn(btn, "bg-foreground text-background")}>
            <Play className="size-4" /> {elapsed ? t.resume : t.start}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setBase(elapsed);
              setSince(null);
            }}
            className={cn(btn, "bg-foreground text-background")}
          >
            <Pause className="size-4" /> {t.pause}
          </button>
        )}
        <button type="button" disabled={since === null} onClick={() => setLaps((l) => [elapsed, ...l])} className={cn(btn, "border border-border")}>
          <Flag className="size-4" /> {t.lap}
        </button>
        <button
          type="button"
          disabled={!elapsed}
          onClick={() => {
            setBase(0);
            setSince(null);
            setLaps([]);
          }}
          className={cn(btn, "text-muted-foreground hover:bg-muted")}
        >
          <RotateCcw className="size-4" /> {t.reset}
        </button>
      </div>
      {laps.length > 0 && (
        <ol className="w-full max-w-sm divide-y divide-border rounded-2xl bg-muted/60 text-sm">
          {laps.map((at, i) => (
            <li key={laps.length - i} className="flex justify-between px-4 py-2 tabular-nums">
              <span className="text-muted-foreground">
                {t.lap} {formatNumber(laps.length - i, locale)}
              </span>
              <span>+{clock(at - (laps[i + 1] ?? 0))}</span>
              <span className="font-semibold">{clock(at)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const PRESETS = [5, 10, 15, 25, 30, 60];

function Timer({ t, locale }: { t: Dict["tools"]; locale: Locale }) {
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null); // paused remainder
  const [done, setDone] = useState(false);
  const beeped = useRef(false);
  const now = useTicker(endAt !== null);
  const total = (minutes * 60 + seconds) * 1000;
  // Until the first tick after starting, "now" is older than the start: show the full span.
  const remaining = endAt !== null ? Math.max(0, Math.min(endAt - now, left ?? total)) : (left ?? total);

  useEffect(() => {
    if (endAt === null || remaining > 0 || beeped.current) return;
    beeped.current = true;
    queueMicrotask(() => {
      setEndAt(null);
      setLeft(null);
      setDone(true);
    });
    try {
      const ctx = new AudioContext();
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator();
        o.frequency.value = 880;
        o.connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.4);
        o.stop(ctx.currentTime + i * 0.4 + 0.2);
      }
    } catch {}
    navigator.vibrate?.([200, 100, 200]);
  }, [endAt, remaining]);

  const running = endAt !== null;
  const pct = total ? Math.min(100, ((total - remaining) / total) * 100) : 0;
  return (
    <div className="flex flex-col items-center gap-6">
      <p className={cn("font-display text-6xl font-bold tabular-nums sm:text-7xl", done && "text-danger")} aria-live="polite">
        {done ? t.timeUp : clock(remaining, false)}
      </p>
      <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-foreground transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      {!running && left === null && (
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-end gap-2">
            <label className="text-center text-xs text-muted-foreground">
              <input type="number" min={0} max={600} value={minutes} onChange={(e) => setMinutes(Math.max(0, Math.min(600, Number(e.target.value) || 0)))} className="h-12 w-20 rounded-xl border border-border bg-background text-center text-lg font-semibold" />
              <span className="mt-1 block">{t.min}</span>
            </label>
            <label className="text-center text-xs text-muted-foreground">
              <input type="number" min={0} max={59} value={seconds} onChange={(e) => setSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))} className="h-12 w-20 rounded-xl border border-border bg-background text-center text-lg font-semibold" />
              <span className="mt-1 block">{t.sec}</span>
            </label>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label={t.presets}>
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMinutes(m);
                  setSeconds(0);
                  setDone(false);
                }}
                className={cn("rounded-full border px-3 py-1 text-sm", minutes === m && seconds === 0 ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}
              >
                {formatNumber(m, locale)} {t.min}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {running ? (
          <button
            type="button"
            onClick={() => {
              setLeft(remaining);
              setEndAt(null);
            }}
            className={cn(btn, "bg-foreground text-background")}
          >
            <Pause className="size-4" /> {t.pause}
          </button>
        ) : (
          <button
            type="button"
            disabled={!remaining}
            onClick={() => {
              beeped.current = false;
              setDone(false);
              setEndAt(Date.now() + remaining);
            }}
            className={cn(btn, "bg-foreground text-background")}
          >
            <Play className="size-4" /> {left !== null ? t.resume : t.start}
          </button>
        )}
        <button
          type="button"
          disabled={!running && left === null && !done}
          onClick={() => {
            setEndAt(null);
            setLeft(null);
            setDone(false);
          }}
          className={cn(btn, "text-muted-foreground hover:bg-muted")}
        >
          <RotateCcw className="size-4" /> {t.reset}
        </button>
      </div>
    </div>
  );
}

export function Stopwatches({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const [tab, setTab] = useState<"stopwatch" | "timer">("stopwatch");
  return (
    <section className="rounded-3xl bg-card p-6 shadow-soft sm:p-10">
      <div className="mx-auto mb-8 flex w-fit rounded-full bg-muted p-1 text-sm font-semibold" role="tablist">
        {(["stopwatch", "timer"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-full px-5 py-2", tab === k ? "bg-foreground text-background" : "text-muted-foreground")}>
            {k === "stopwatch" ? t.stopwatch : t.timer}
          </button>
        ))}
      </div>
      {/* Both stay mounted, so switching tabs doesn't stop a running clock. */}
      <div hidden={tab !== "stopwatch"}>
        <Stopwatch t={t} locale={locale} />
      </div>
      <div hidden={tab !== "timer"}>
        <Timer t={t} locale={locale} />
      </div>
    </section>
  );
}
