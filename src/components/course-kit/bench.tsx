"use client";

import { ChevronLeft, ChevronRight, ClipboardList, Copy, Eye, FlaskConical, FolderOpen, Maximize2, Minimize2, Pause, Pencil, Play, RotateCcw, Save, Trash2, Undo2, X } from "@/components/icons";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { M } from "@/components/course-kit/maths-text";
import { useConfirm } from "@/components/ui/confirm";
import { lockScroll } from "@/lib/browser/scroll-lock";
import { cn } from "@/lib/utils";

import { chip, chipRow, LabFrame, useLabUse } from "@/components/ict/labs/shared";

/*
 * The bench every lab stands on. A lab keeps everything the learner can change in one plain object;
 * the bench then gives, the same way everywhere: undo and redo, back to the start, guided
 * experiments (do this → guess → see), a notebook of readings to compare, saved set-ups and full
 * screen. Saved things stay on this device (localStorage).
 */

/** True on a lab's own page (experiments open), false inside a lesson (they wait behind a button). */
export const BenchPlace = createContext(false);
/** In an exam: the lab itself, without experiments and ready examples. */
export const BenchPlain = createContext(false);

export type Experiment<S> = { title: string; /** What to do or watch. */ ask: string; /** What happened and why, shown when asked for. */ see: string; set: Partial<S> };
export type Reading = [label: string, value: string | number][];

type Row<S> = { v: Reading; s: S };
type Store<S> = { saved: { name: string; s: S }[]; log: Row<S>[] };

function load<S>(key: string): Store<S> {
  try {
    const j = JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<Store<S>>;
    return { saved: Array.isArray(j.saved) ? j.saved : [], log: Array.isArray(j.log) ? j.log : [] };
  } catch {
    return { saved: [], log: [] };
  }
}

export type BenchState<S> = { s: S; set: (p: Partial<S>) => void; undo: () => void; redo: () => void; reset: () => void; canUndo: boolean; canRedo: boolean };

/** The lab's state with its history. Quick changes to the same thing (a slider, typing, a drag) are one step back. */
export function useBench<S extends object>(initial: S): BenchState<S> {
  const [start] = useState(initial);
  const [h, setH] = useState<{ past: S[]; now: S; next: S[] }>({ past: [], now: initial, next: [] });
  const last = useRef({ keys: "", at: 0 });
  const mark = useLabUse();
  const set = (p: Partial<S>) => {
    mark();
    const keys = Object.keys(p).join();
    const at = Date.now();
    const same = keys === last.current.keys && at - last.current.at < 500;
    last.current = { keys, at };
    setH((x) => ({ past: same && x.past.length ? x.past : [...x.past.slice(-60), x.now], now: { ...x.now, ...p }, next: [] }));
  };
  const go = (f: (x: typeof h) => typeof h) => {
    last.current = { keys: "", at: 0 };
    setH(f);
  };
  return {
    s: h.now,
    set,
    undo: () => go((x) => (x.past.length ? { past: x.past.slice(0, -1), now: x.past[x.past.length - 1], next: [x.now, ...x.next] } : x)),
    redo: () => go((x) => (x.next.length ? { past: [...x.past, x.now], now: x.next[0], next: x.next.slice(1) } : x)),
    reset: () => go((x) => ({ past: [...x.past, x.now], now: start, next: [] })),
    canUndo: h.past.length > 0,
    canRedo: h.next.length > 0,
  };
}

const tool = "grid size-9 max-sm:size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30";

/** A lab's card: the tool row, the open panel (experiments, notebook, saved), then the lab itself. */
export function Bench<S extends object>({ lab, bench, experiments: all = [], reading, children }: { lab: string; bench: BenchState<S>; experiments?: Experiment<S>[]; /** The values worth writing down right now. */ reading?: Reading; children: ReactNode }) {
  const own = useContext(BenchPlace);
  const experiments = useContext(BenchPlain) ? [] : all;
  const key = `nd.ict.bench.${lab}`;
  const [store, setStore] = useState<Store<S>>(() => load<S>(key));
  const [panel, setPanel] = useState<null | "exp" | "log" | "saved">(own && experiments.length ? "exp" : null);
  const [exp, setExp] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const [name, setName] = useState("");
  const [full, setFull] = useState(false);
  const [confirm, dialog] = useConfirm("bn");
  const keep = (n: Store<S>) => {
    setStore(n);
    try {
      localStorage.setItem(key, JSON.stringify(n));
    } catch {}
  };
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", k);
    const free = lockScroll();
    return () => {
      document.removeEventListener("keydown", k);
      free();
    };
  }, [full]);

  const record = () => {
    if (!reading) return;
    keep({ ...store, log: [...store.log, { v: reading, s: bench.s }].slice(-30) });
    setPanel("log");
  };
  const save = () => {
    const n = name.trim().slice(0, 40) || `পরীক্ষা ${store.saved.length + 1}`;
    keep({ ...store, saved: [{ name: n, s: bench.s }, ...store.saved.filter((x) => x.name !== n)].slice(0, 20) });
    setName("");
  };
  const tab = (k: "exp" | "log" | "saved", icon: ReactNode, label: string, n: number) => (
    <button type="button" aria-expanded={panel === k} onClick={() => setPanel(panel === k ? null : k)} className={cn(chip(panel === k), "inline-flex items-center gap-1.5 px-3 max-sm:px-2.5 [&_svg]:size-4 max-sm:[&_svg]:hidden")}>
      {icon} {label}
      {n > 0 && <span className="text-xs opacity-70">{n.toLocaleString("bn-BD")}</span>}
    </button>
  );
  const cur = exp === null ? null : experiments[exp];
  // Columns of the notebook: every label met so far, in order.
  const heads = [...new Set(store.log.flatMap((r) => r.v.map((x) => x[0])))];

  return (
    <div className={cn(full && "fixed inset-0 z-[70] overflow-y-auto bg-background p-2 sm:p-4")}>
      {dialog}
      <LabFrame>
        <div className="mb-3 flex items-center gap-2 border-b border-border/60 pb-3">
          <div className={cn(chipRow, "min-w-0")}>
            {experiments.length > 0 && tab("exp", <FlaskConical />, "পরীক্ষা", experiments.length)}
            {reading && tab("log", <ClipboardList />, "খাতা", store.log.length)}
            {tab("saved", <FolderOpen />, "সেভ", store.saved.length)}
          </div>
          <div className="ml-auto flex items-center">
            <button type="button" onClick={bench.undo} disabled={!bench.canUndo} className={tool} aria-label="আগের অবস্থায় ফেরো" title="আগের অবস্থায় ফেরো">
              <Undo2 className="size-4" />
            </button>
            <button type="button" onClick={bench.redo} disabled={!bench.canRedo} className={tool} aria-label="আবার করো" title="আবার করো">
              <Undo2 className="size-4 -scale-x-100" />
            </button>
            <button type="button" onClick={() => (bench.reset(), setExp(null))} className={tool} aria-label="শুরুর অবস্থা" title="শুরুর অবস্থা">
              <RotateCcw className="size-4" />
            </button>
            <button type="button" onClick={() => setFull((f) => !f)} className={tool} aria-label={full ? "ছোট করো" : "পুরো পর্দা"} title={full ? "ছোট করো" : "পুরো পর্দা"}>
              {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </div>
        </div>

        {panel === "exp" && (
          <div className="mb-4 rounded-2xl bg-muted/50 p-3">
            <div className={chipRow}>
              {experiments.map((e, i) => (
                <button key={e.title} type="button" onClick={() => (bench.set(e.set), setExp(i), setSeen(false))} className={cn(chip(exp === i), exp !== i && "bg-card")}>
                  {e.title}
                </button>
              ))}
            </div>
            {!cur ? (
              <p className="mt-2 text-sm text-muted-foreground">একটি পরীক্ষা বেছে নাও। ল্যাব নিজে সেজে যাবে, তারপর মান বদলে দেখো।</p>
            ) : (
              <div className="mt-3 text-[15px] leading-relaxed">
                <p><M>{cur.ask}</M></p>
                {seen ? (
                  <p className="mt-2 rounded-xl bg-card px-3 py-2"><M>{cur.see}</M></p>
                ) : (
                  <button type="button" onClick={() => setSeen(true)} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background">
                    <Eye className="size-4" /> কী হলো, মিলিয়ে দেখো
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {panel === "log" && reading && (
          <div className="mb-4 rounded-2xl bg-muted/50 p-3">
            {store.log.length === 0 ? (
              <p className="text-sm text-muted-foreground">এখনকার মানগুলো লিখে রাখো, একটা কিছু বদলাও, আবার লেখো। কোনটা বদলালে কোনটা বদলায়, পাশাপাশি দেখা যাবে।</p>
            ) : (
              <div className="nd-scroll-thin max-h-72 overflow-auto rounded-xl bg-card">
                <table className="w-full min-w-max text-sm">
                  <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left">#</th>
                      {heads.map((h) => (
                        <th key={h} className="px-2.5 py-1.5 text-left">{h}</th>
                      ))}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {store.log.map((r, i) => (
                      <tr key={i} className="border-t border-border/60">
                        <td className="px-2.5 py-1.5 text-muted-foreground">{i + 1}</td>
                        {heads.map((h) => {
                          const v = r.v.find((x) => x[0] === h)?.[1] ?? "";
                          const was = store.log[i - 1]?.v.find((x) => x[0] === h)?.[1];
                          return (
                            <td key={h} className={cn("max-w-56 break-words px-2.5 py-1.5 font-mono", i > 0 && was !== v && "bg-warning-soft font-bold")}>{v}</td>
                          );
                        })}
                        <td className="px-1.5">
                          <button type="button" onClick={() => bench.set(r.s)} className="rounded-full px-2 py-1 text-xs font-semibold hover:bg-muted">ফিরে যাও</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={record} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background">
                <Pencil className="size-4" /> এখনকার মান লেখো
              </button>
              {store.log.length > 0 && (
                <>
                  <button type="button" onClick={() => void navigator.clipboard?.writeText([heads.join("\t"), ...store.log.map((r) => heads.map((h) => r.v.find((x) => x[0] === h)?.[1] ?? "").join("\t"))].join("\n"))} className={tool} aria-label="খাতা কপি করো" title="খাতা কপি করো">
                    <Copy className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => (await confirm({ title: "খাতা খালি করবে?", text: "লেখা সব মান মুছে যাবে।", mode: "forever", confirmLabel: "খালি করো", icon: <Trash2 /> })) && keep({ ...store, log: [] })}
                    className={tool}
                    aria-label="খাতা খালি করো"
                    title="খাতা খালি করো"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {panel === "saved" && (
          <div className="mb-4 rounded-2xl bg-muted/50 p-3">
            <form onSubmit={(e) => (e.preventDefault(), save())} className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="এই পরীক্ষার একটি নাম দাও" aria-label="পরীক্ষার নাম" className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:border-foreground/30" />
              <button type="submit" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
                <Save className="size-4" /> সেভ
              </button>
            </form>
            {store.saved.length > 0 && (
              <ul className="mt-2 flex flex-col divide-y divide-border/60 rounded-xl bg-card">
                {store.saved.map((x) => (
                  <li key={x.name} className="flex items-center">
                    <button type="button" onClick={() => bench.set(x.s)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm font-semibold hover:underline">{x.name}</button>
                    <button type="button" onClick={async () => (await confirm({ title: "এটি মুছবে?", text: x.name, mode: "forever", confirmLabel: "মুছে ফেলো", icon: <Trash2 /> })) && keep({ ...store, saved: store.saved.filter((y) => y !== x) })} className={tool} aria-label={`${x.name} মুছে ফেলো`}>
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted-foreground">এই ডিভাইসে থাকবে।</p>
          </div>
        )}

        {children}
      </LabFrame>
    </div>
  );
}

/* ---------- controls shared by the labs ---------- */

export const label = "mb-1 block text-xs font-semibold text-muted-foreground";

export function Seg<T extends string | number>({ title, value, options, onChange }: { title?: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div className="min-w-0">
      {title && <span className={label}>{title}</span>}
      <div className={chipRow} role="group" aria-label={title}>
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={chip(v === value)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Slider({ title, value, min, max, step = 1, show, onChange }: { title: string; value: number; min: number; max: number; step?: number; show?: string; onChange: (v: number) => void }) {
  return (
    <label className="block min-w-0">
      <span className="flex items-baseline justify-between gap-2 text-xs font-semibold text-muted-foreground">
        {title} <b className="font-mono text-sm text-foreground">{show ?? value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-9 w-full accent-foreground" />
    </label>
  );
}

/** A row of tappable bits with their place values. */
export function BitRow({ bits, onFlip, weights = true, name }: { bits: string; onFlip: (i: number) => void; weights?: boolean; name: string }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-2" role="group" aria-label={name}>
      {(bits.match(/.{1,4}/g) ?? []).map((g, k) => (
        <span key={k} className="flex gap-1">
          {[...g].map((b, j) => {
            const i = k * 4 + j;
            return (
              <button key={j} type="button" onClick={() => onFlip(i)} aria-pressed={b === "1"} aria-label={`${name}, ${2 ** (bits.length - 1 - i)} ঘর`} className="flex w-9 flex-col items-center">
                {weights && <span className="text-[11px] tabular-nums text-muted-foreground">{2 ** (bits.length - 1 - i)}</span>}
                <span className={cn("grid h-9 w-full place-items-center rounded-lg font-mono text-base font-bold transition active:scale-95", b === "1" ? "bg-success text-background" : "bg-muted text-muted-foreground")}>{b}</span>
              </button>
            );
          })}
        </span>
      ))}
    </div>
  );
}
export const flip = (bits: string, i: number) => bits.slice(0, i) + (bits[i] === "1" ? "0" : "1") + bits.slice(i + 1);

export type Player = { i: number; n: number; playing: boolean; ms: number; go: (i: number) => void; toggle: () => void; setMs: (ms: number) => void };

/** Walks through n steps by hand or by itself. A new `id` starts again, at the first step or (`end`) the last. */
export function usePlayer(n: number, id: string, { end = false, ms: ms0 = 800, stopAt }: { end?: boolean; ms?: number; stopAt?: (i: number) => boolean } = {}): Player {
  const [was, setWas] = useState(id);
  const [at, setAt] = useState(end ? n - 1 : 0);
  const [playing, setPlaying] = useState(false);
  const [ms, setMs] = useState(ms0);
  if (was !== id) {
    setWas(id);
    setAt(end ? n - 1 : 0);
    setPlaying(false);
  }
  const i = Math.max(0, Math.min(at, n - 1));
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      const next = i + 1;
      if (next < n) setAt(next);
      if (next >= n - 1 || stopAt?.(next)) setPlaying(false);
    }, ms);
    return () => clearTimeout(t);
  }, [playing, i, n, ms, stopAt]);
  return {
    i,
    n,
    playing,
    ms,
    go: (x) => (setPlaying(false), setAt(Math.max(0, Math.min(x, n - 1)))),
    toggle: () => {
      if (!playing && i >= n - 1) setAt(0);
      setPlaying((p) => !p && n > 1);
    },
    setMs,
  };
}

const SPEEDS = [
  [1500, "ধীরে"],
  [800, "মাঝারি"],
  [300, "দ্রুত"],
] as const;

/** Back, play, forward, a slider to any step, and the speed. */
export function PlayerBar({ p, name = "ধাপ" }: { p: Player; name?: string }) {
  if (p.n < 2) return null;
  const k = SPEEDS.findIndex((x) => x[0] === p.ms);
  const round = "grid size-10 max-sm:size-9 shrink-0 place-items-center rounded-full transition active:scale-95 disabled:opacity-30";
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button type="button" onClick={() => p.go(p.i - 1)} disabled={p.i === 0} aria-label={`আগের ${name}`} className={cn(round, "bg-muted")}>
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" onClick={p.toggle} aria-label={p.playing ? "থামাও" : "চালাও"} className={cn(round, "bg-primary text-primary-foreground")}>
        {p.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
      <button type="button" onClick={() => p.go(p.i + 1)} disabled={p.i >= p.n - 1} aria-label={`পরের ${name}`} className={cn(round, "bg-muted")}>
        <ChevronRight className="size-5" />
      </button>
      <input type="range" min={0} max={p.n - 1} value={p.i} onChange={(e) => p.go(Number(e.target.value))} aria-label={name} className="h-9 w-0 min-w-0 flex-1 accent-foreground" />
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {name} {p.i + 1}/{p.n}
      </span>
      <button type="button" onClick={() => p.setMs(SPEEDS[(k + 1) % SPEEDS.length][0])} className="h-9 shrink-0 rounded-full bg-muted px-2.5 text-xs font-semibold" title="গতি বদলাও">
        {SPEEDS[k < 0 ? 1 : k][1]}
      </button>
    </div>
  );
}

/** A labelled value in a tile. */
export function Tile({ name, children, on, className }: { name: string; children: ReactNode; on?: boolean; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-2xl p-3", on ? "bg-foreground text-background" : "bg-muted/60", className)}>
      <span className={cn("block text-xs font-semibold", on ? "text-background/70" : "text-muted-foreground")}>{name}</span>
      <span className="mt-0.5 block break-words font-mono text-lg font-bold">{children}</span>
    </div>
  );
}
