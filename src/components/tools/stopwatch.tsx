"use client";

import { Copy, Flag, Maximize, Minimize, Pause, Play, Plus, RotateCcw } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";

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

/** Keyboard shortcuts for the visible clock; ignored while typing in a field. */
function useKeys(active: boolean, map: Record<string, () => void>) {
  const ref = useRef(map);
  useEffect(() => {
    ref.current = map;
  });
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      const k = e.key === " " ? "space" : e.key.toLowerCase();
      const fn = ref.current[k];
      if (!fn) return;
      if (k === "space" && el.tagName === "BUTTON") return; // the button handles its own Space
      e.preventDefault();
      fn();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active]);
}

/** Keep the screen on while a clock runs (where the browser allows it). */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    let live = true;
    const get = () =>
      (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
        .request("screen")
        .then((l) => (live ? (lock = l) : void l.release()))
        .catch(() => {});
    void get();
    const vis = () => document.visibilityState === "visible" && void get();
    document.addEventListener("visibilitychange", vis);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", vis);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}

/** Show the running clock in the tab title. */
function useTitle(text: string | null) {
  const original = useRef<string | null>(null);
  useEffect(() => {
    if (original.current === null) original.current = document.title.replace(/^[\d:.]+ · /, "");
    document.title = text ? `${text} · ${original.current}` : original.current;
  }, [text]);
  useEffect(() => () => void (original.current !== null && (document.title = original.current)), []);
}

function Stopwatch({ t, locale, active }: { t: Dict["tools"]; locale: Locale; active: boolean }) {
  const X = t.clockx;
  const [base, setBase] = useState(0); // ms banked before the current run
  const [since, setSince] = useState<number | null>(null);
  const [laps, setLaps] = useState<number[]>([]);
  const now = useTicker(since !== null);
  const elapsed = base + (since !== null ? Math.max(0, now - since) : 0);
  const toggle = () => {
    if (since === null) setSince(Date.now());
    else {
      setBase(elapsed);
      setSince(null);
    }
  };
  const lap = () => since !== null && setLaps((l) => [elapsed, ...l]);
  const reset = () => {
    setBase(0);
    setSince(null);
    setLaps([]);
  };
  useKeys(active, { space: toggle, l: lap, r: reset });
  useWakeLock(since !== null);
  useTitle(active && since !== null ? clock(elapsed, false) : null);
  const splits = laps.map((at, i) => at - (laps[i + 1] ?? 0));
  const fast = splits.length > 2 ? Math.min(...splits) : -1;
  const slow = splits.length > 2 ? Math.max(...splits) : -1;
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="font-display text-6xl font-bold tabular-nums sm:text-7xl [:fullscreen_&]:text-[16vw]" aria-live="off">
        {clock(elapsed)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {since === null ? (
          <button type="button" onClick={toggle} className={cn(btn, "bg-foreground text-background")}>
            <Play className="size-4" /> {elapsed ? t.resume : t.start}
          </button>
        ) : (
          <button type="button" onClick={toggle} className={cn(btn, "bg-foreground text-background")}>
            <Pause className="size-4" /> {t.pause}
          </button>
        )}
        <button type="button" disabled={since === null} onClick={lap} className={cn(btn, "border border-border")}>
          <Flag className="size-4" /> {t.lap}
        </button>
        <button
          type="button"
          disabled={!elapsed}
          onClick={reset}
          className={cn(btn, "text-muted-foreground hover:bg-muted")}
        >
          <RotateCcw className="size-4" /> {t.reset}
        </button>
      </div>
      {laps.length > 0 && (
        <div className="flex w-full max-w-md flex-col gap-2">
          <ol className="nd-scroll-thin max-h-80 divide-y divide-border overflow-y-auto rounded-2xl bg-muted/60 text-sm">
            {laps.map((at, i) => (
              <li key={laps.length - i} className={cn("flex items-center justify-between gap-2 px-4 py-2 tabular-nums", splits[i] === fast && "text-success", splits[i] === slow && "text-danger")}>
                <span className="text-muted-foreground">
                  {t.lap} {formatNumber(laps.length - i, locale)}
                  {splits[i] === fast && <span className="ml-2 text-xs font-semibold text-success">{X.fastest}</span>}
                  {splits[i] === slow && <span className="ml-2 text-xs font-semibold text-danger">{X.slowest}</span>}
                </span>
                <span>+{clock(splits[i])}</span>
                <span className="font-semibold text-foreground">{clock(at)}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                ?.writeText(laps.map((at, i) => `${t.lap} ${laps.length - i}\t+${clock(splits[i])}\t${clock(at)}`).reverse().join("\n"))
                .then(() => toast(X.copied))
            }
            className="inline-flex h-9 items-center gap-1.5 self-end rounded-full border border-border px-3 text-sm font-semibold hover:bg-muted"
          >
            <Copy className="size-4" /> {X.copyLaps}
          </button>
        </div>
      )}
    </div>
  );
}

const PRESETS = [5, 10, 15, 25, 30, 60];

function Timer({ t, locale, active }: { t: Dict["tools"]; locale: Locale; active: boolean }) {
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
  const start = () => {
    if (!remaining) return;
    beeped.current = false;
    setDone(false);
    setEndAt(Date.now() + remaining);
  };
  const pause = () => {
    setLeft(remaining);
    setEndAt(null);
  };
  const reset = () => {
    setEndAt(null);
    setLeft(null);
    setDone(false);
  };
  useKeys(active, { space: () => (running ? pause() : start()), r: reset });
  useWakeLock(running);
  useTitle(active && running ? clock(remaining, false) : null);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className={cn("font-display text-6xl font-bold tabular-nums sm:text-7xl [:fullscreen_&]:text-[16vw]", done && "text-danger")} aria-live="polite">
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
          <button type="button" onClick={pause} className={cn(btn, "bg-foreground text-background")}>
            <Pause className="size-4" /> {t.pause}
          </button>
        ) : (
          <button
            type="button"
            disabled={!remaining}
            onClick={start}
            className={cn(btn, "bg-foreground text-background")}
          >
            <Play className="size-4" /> {left !== null ? t.resume : t.start}
          </button>
        )}
        <button
          type="button"
          disabled={!running && left === null && !done}
          onClick={reset}
          className={cn(btn, "text-muted-foreground hover:bg-muted")}
        >
          <RotateCcw className="size-4" /> {t.reset}
        </button>
        {(running || left !== null) && (
          <button
            type="button"
            onClick={() => (running ? setEndAt((e) => (e ?? Date.now()) + 60_000) : setLeft((l) => (l ?? 0) + 60_000))}
            className={cn(btn, "border border-border")}
          >
            <Plus className="size-4" /> {t.clockx.plus}
          </button>
        )}
      </div>
    </div>
  );
}

export function Stopwatches({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const [tab, setTab] = useState<"stopwatch" | "timer">("stopwatch");
  const [full, setFull] = useState(false);
  const box = useRef<HTMLElement>(null);
  const X = t.clockx;
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void box.current?.requestFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    const h = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);
  useKeys(true, { f: toggleFull });
  return (
    <section ref={box} className="relative rounded-3xl bg-card p-6 shadow-soft sm:p-10 [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:justify-center [&:fullscreen]:rounded-none">
      <button type="button" onClick={toggleFull} aria-label={full ? X.exitFull : X.full} title={full ? X.exitFull : X.full} className="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
        {full ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
      </button>
      <div className="mx-auto mb-8 flex w-fit rounded-full bg-muted p-1 text-sm font-semibold" role="tablist">
        {(["stopwatch", "timer"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-full px-5 py-2", tab === k ? "bg-foreground text-background" : "text-muted-foreground")}>
            {k === "stopwatch" ? t.stopwatch : t.timer}
          </button>
        ))}
      </div>
      {/* Both stay mounted, so switching tabs doesn't stop a running clock. */}
      <div hidden={tab !== "stopwatch"}>
        <Stopwatch t={t} locale={locale} active={tab === "stopwatch"} />
      </div>
      <div hidden={tab !== "timer"}>
        <Timer t={t} locale={locale} active={tab === "timer"} />
      </div>
      <p className="mt-8 hidden text-center text-xs text-muted-foreground sm:block">{X.keys}</p>
      <p className="mt-2 text-center text-xs text-muted-foreground">{X.awake}</p>
    </section>
  );
}
