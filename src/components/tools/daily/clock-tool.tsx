"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { focusAction } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { Check, Copy, Flag, Maximize, Minimize, Pause, Play, Plus, RotateCcw, SkipForward } from "@/components/icons";
import { hush, ring, tell, wake, type Bell, type Hush } from "@/lib/browser/sounds";
import type { Locale } from "@/lib/i18n/config";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { toBanglaDigits } from "@/lib/tools/amount-words";
import { dayFrom, weekday, ymdOf } from "@/lib/tools/daily/calendar";
import { after, begin, face, faceLeft, goOn, hold, laps, LIMITS, perDay, planOf, PLANS, spent, type Done, type Focus, type Phase, type Plan, type PlanKey, type Run } from "@/lib/tools/daily/clock";
import { cn } from "@/lib/utils";

import { chip, fill, Input } from "../base/parts";
import { card, cell, Pick } from "../results/frame";
import { todayDhaka, useStored } from "../ui";

type Tab = "focus" | "watch" | "timer";
type Saved = {
  v: 1;
  tab: Tab;
  plan: Plan;
  auto: boolean;
  bell: Bell;
  hush: Hush;
  tell: boolean;
  keep: boolean;
  label: string;
  focus: Focus | null;
  next: { phase: Phase; round: number };
  watch: { run: Run | null; laps: number[] };
  timer: { run: Run | null; ms: number; set: number; warn: boolean; warned: boolean; over: boolean };
  log: (Done & { who?: string })[];
};
const START: Saved = {
  v: 1, tab: "focus", plan: { ...PLANS.classic }, auto: false, bell: "bell", hush: "none", tell: false, keep: true, label: "",
  focus: null, next: { phase: "study", round: 0 }, watch: { run: null, laps: [] }, timer: { run: null, ms: 1_500_000, set: 1_500_000, warn: false, warned: false, over: false }, log: [],
};
const valid = (x: unknown) => {
  const s = x as Partial<Saved> | null;
  return !!s && s.v === 1 && !!s.plan && !!s.next && !!s.watch && Array.isArray(s.watch.laps) && !!s.timer && typeof s.timer.ms === "number" && Array.isArray(s.log);
};
const LAST = "nd.tools.clock.last";
const now = () => Date.now();
const dhaka = (ms: number) => new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);

/** Time goes on only while something runs. */
function useNow(on: boolean, every: number): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    const tick = () => setT(now());
    queueMicrotask(tick);
    if (!on) return;
    const id = window.setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [on, every]);
  return t;
}
/** The screen stays on while a clock runs, where the browser allows it. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let live = true;
    const get = () => {
      if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => (live ? (lock = l) : void l.release()), () => {});
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", get);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}

/** A focus clock whose rounds count in the study plan, a stopwatch and a timer; all three go on while another is open. */
export function ClockTool({ locale, L }: { locale: Locale; L: DailyText }) {
  const T = L.clock;
  const bn = locale === "bn";
  const [s, setS, ready] = useStored<Saved>("nd.tools.clock.v1", START, valid);
  const { tab, focus, plan, watch, timer } = s;
  const account = useAccount();
  const me = account.user?.id ?? null;
  const known = !!me || account.status === "ready";
  const [full, setFull] = useState(false);
  const box = useRef<HTMLElement>(null);
  const watching = !!watch.run && watch.run.held === null;
  const timing = !!timer.run && timer.run.held === null;
  const focusing = !!focus && focus.held === null;
  const t = useNow(watching || timing || focusing, watching && tab === "watch" ? 100 : 250);
  /** The clock's own reading may be a moment older than the press that started it. */
  const at = (r: Run | null) => (r ? spent(r, Math.max(t, r.from)) : 0);

  const n = (v: number | string) => (bn ? toBanglaDigits(v) : String(v));
  const length = (sec: number) => {
    const m = Math.round(sec / 60);
    return m >= 60 ? fill(T.hm, { h: n(Math.floor(m / 60)), m: n(m % 60) }) : fill(T.m, { m: n(m) });
  };

  /* ---- the plan */
  const sending = useRef(false);
  const send = useCallback(async (d: Done & { who?: string }) => {
    const r = await focusAction({ seconds: Math.floor(d.seconds), label: d.label || null, ref: null, day: d.day, finished: d.whole }).catch(() => ({ error: "failed" as string | undefined }));
    // Refused for good (a day already full): not asked again.
    if (!r.error || r.error !== "failed") setS((o) => ({ ...o, log: o.log.map((x) => (x.at === d.at ? { ...x, sent: !r.error, who: undefined } : x)) }));
    return !r.error;
  }, [setS]);
  useEffect(() => {
    if (!ready || !me || sending.current) return;
    const day = todayDhaka();
    const late = s.log.filter((x) => x.who === me && !x.sent && (x.day === day || x.day === ymdOf(dayFrom(day)! - 1)));
    if (!late.length) return;
    sending.current = true;
    const retry = async () => {
      for (const x of late) await send(x);
      sending.current = false;
    };
    void retry();
    // Once for each person who opens it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, me]);

  const start = (phase: Phase, round: number) => setS((o) => ({ ...o, focus: begin(o.plan, phase, round, o.label.trim().slice(0, 200), now()) }));
  /** A stretch is over: it is written down, sent if they want, and the next one waits or begins. */
  const finish = (f: Focus, whole: boolean) => {
    const ended = whole ? f.from + f.still + f.ms : now();
    const next = after(f, plan);
    // Two tabs of this page see the same end; only one of them writes it down.
    const first = localStorage.getItem(LAST) !== String(f.from);
    try {
      localStorage.setItem(LAST, String(f.from));
    } catch {}
    const seconds = Math.min(f.ms, spent(f, ended)) / 1000;
    const fresh = now() - ended < 60_000;
    let done: (Done & { who?: string }) | null = null;
    if (f.phase === "study" && first) {
      if (seconds < 60) toast(T.tooShort);
      else done = { at: f.from, day: dhaka(ended), seconds: Math.floor(seconds), label: f.label, whole, ...(me && s.keep ? { who: me } : {}) };
    }
    const count = f.phase !== "study" || whole ? next : { phase: "study" as const, round: f.round };
    setS((o) => ({ ...o, log: done ? [...o.log, done].slice(-400) : o.log, next: count, focus: o.auto && whole && fresh ? begin(o.plan, count.phase, count.round, o.label.trim().slice(0, 200), now()) : null }));
    if (whole && fresh && first) {
      ring(s.bell);
      navigator.vibrate?.([200, 100, 200]);
      const text = f.phase === "study" ? T.studyOver : T.breakOver;
      toast(text, 6000);
      if (s.tell) void tell(text, f.label);
    }
    if (done?.who) void send(done).then((ok) => toast(ok ? fill(T.kept, { t: length(done.seconds) }) : T.notKept, 5000));
  };
  const focusLeft = focus ? Math.max(0, focus.ms - at(focus)) : 0;
  useEffect(() => {
    // Whose study it was is known before it is written down.
    if (!ready || !known || !focus || focus.held !== null || !t || focusLeft > 0) return;
    const id = window.setTimeout(() => finish(focus, true), 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, known, focus, focusLeft <= 0, t > 0]);

  /* ---- the timer */
  const timerLeft = Math.max(0, timer.ms - at(timer.run));
  const setTimer = (x: Partial<Saved["timer"]>) => setS((o) => ({ ...o, timer: { ...o.timer, ...x } }));
  useEffect(() => {
    if (!ready || !timing || !t) return;
    const over = timerLeft <= 0;
    const near = timer.warn && !timer.warned && timerLeft <= 300_000 && timer.ms > 300_000;
    if (!over && !near) return;
    const late = now() - (timer.run!.from + timer.run!.still + timer.ms) > 60_000;
    const id = window.setTimeout(() => {
      if (over) setTimer({ run: null, over: true });
      else setTimer({ warned: true });
      if (late) return;
      ring(s.bell, over ? 3 : 1);
      navigator.vibrate?.(over ? [200, 100, 200] : 100);
      toast(over ? T.over : T.fiveLeft, 6000);
      if (s.tell) void tell(over ? T.over : T.fiveLeft, "");
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, timing, t > 0, timerLeft <= 0, timerLeft <= 300_000, timer.warn, timer.warned]);

  /* ---- presses */
  const press: Record<Tab, () => void> = {
    focus: () => {
      wake();
      if (!focus) start(s.next.phase, s.next.round);
      else setS((o) => ({ ...o, focus: o.focus && { ...o.focus, ...(o.focus.held === null ? hold(o.focus, now()) : goOn(o.focus, now())) } }));
    },
    watch: () => setS((o) => ({ ...o, watch: { ...o.watch, run: !o.watch.run ? { from: now(), held: null, still: 0 } : o.watch.run.held === null ? hold(o.watch.run, now()) : goOn(o.watch.run, now()) } })),
    timer: () => {
      wake();
      if (!timer.run) {
        if (timer.set > 0) setTimer({ run: { from: now(), held: null, still: 0 }, ms: timer.set, over: false, warned: false });
      } else setTimer({ run: timing ? hold(timer.run, now()) : goOn(timer.run, now()) });
    },
  };
  const lap = () => watching && setS((o) => ({ ...o, watch: { ...o.watch, laps: [spent(o.watch.run!, now()), ...o.watch.laps].slice(0, 500) } }));
  const zero: Record<Tab, () => void> = {
    focus: () => setS((o) => ({ ...o, focus: null, next: { phase: "study", round: 0 } })),
    watch: () => setS((o) => ({ ...o, watch: { run: null, laps: [] } })),
    timer: () => setTimer({ run: null, over: false, warned: false, ms: timer.set }),
  };
  const turnFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void box.current?.requestFullscreen?.().catch(() => {});
  };
  const keys = useRef<Record<string, () => void>>({});
  useEffect(() => {
    // R never throws a round away by a slip of the finger: only a stopwatch or timer.
    keys.current = { " ": press[tab], l: () => tab === "watch" && lap(), r: () => tab !== "focus" && zero[tab](), f: turnFull };
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable || el.closest("[role=dialog]")) return;
      if (e.key === " " && /^(BUTTON|A)$/.test(el.tagName)) return;
      const run = keys.current[e.key.toLowerCase()];
      if (!run) return;
      e.preventDefault();
      run();
    };
    const screen = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", down);
    document.addEventListener("fullscreenchange", screen);
    return () => {
      window.removeEventListener("keydown", down);
      document.removeEventListener("fullscreenchange", screen);
    };
  }, []);

  useAwake(watching || timing || focusing);
  const quiet = focusing && focus?.phase === "study" ? s.hush : "none";
  useEffect(() => hush(quiet), [quiet]);
  /* the open clock in the tab's title */
  const shown = tab === "focus" ? focusing && faceLeft(focusLeft) : tab === "timer" ? timing && faceLeft(timerLeft) : watching && face(at(watch.run));
  const title = useRef("");
  useEffect(() => {
    if (!title.current) title.current = document.title;
    document.title = shown ? `${n(shown)} · ${title.current}` : title.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  useEffect(() => () => void (title.current && (document.title = title.current)), []);

  const askTell = async (on: boolean) => {
    if (on && "Notification" in window && Notification.permission !== "granted") {
      const got = await Notification.requestPermission().catch(() => "denied");
      if (got !== "granted") return toast(T.tellNo, 6000);
    }
    setS((o) => ({ ...o, tell: on }));
  };

  /* ---- what is shown */
  const phase = focus?.phase ?? s.next.phase;
  const round = focus?.round ?? s.next.round;
  const own = planOf(plan);
  const [mine, setMine] = useState(false);
  const setPlan = (p: Plan) => setS((o) => ({ ...o, plan: p }));
  const today = ready ? todayDhaka() : null;
  const week = today ? Array.from({ length: 7 }, (_, i) => dayFrom(today)! - 6 + i) : [];
  const sums = perDay(s.log, week.map(ymdOf));
  const most = Math.max(...sums, 1);
  const done = today ? s.log.filter((x) => x.day === today).reverse() : [];
  const rows = laps(watch.laps);

  const main = (label: string, icon: ReactNode, onClick: () => void, off = false) => <button type="button" data-main disabled={off} onClick={onClick} className="inline-flex h-12 min-w-36 items-center justify-center gap-2 rounded-2xl bg-primary px-6 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40">{icon} {label}</button>;
  const side = (label: string, icon: ReactNode, onClick: () => void, off = false) => <button type="button" disabled={off} onClick={onClick} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-40">{icon} {label}</button>;
  const go = (on: boolean, held: boolean) => (on ? main(T.pause, <Pause className="size-5" />, press[tab]) : main(held ? T.resume : T.start, <Play className="size-5" />, press[tab]));

  return (
    <div data-clock data-ready={ready || undefined} className={cn(tab !== "watch" && "lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]")}>
      <section ref={box} className={cn(card, "min-w-0 p-3 sm:p-4 [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:rounded-none", !ready && "invisible")}>
        <div className="flex items-center gap-2">
          <div className="flex-1"><Pick label={T.tabs} value={tab} options={[["focus", T.focus], ["watch", T.watch], ["timer", T.timer]]} onChange={(k) => setS((o) => ({ ...o, tab: k }))} /></div>
          <button type="button" onClick={turnFull} aria-label={full ? T.exitFull : T.full} title={full ? T.exitFull : T.full} className="grid size-12 shrink-0 place-items-center rounded-2xl text-muted-foreground transition hover:bg-muted hover:text-foreground max-sm:hidden">{full ? <Minimize className="size-5" /> : <Maximize className="size-5" />}</button>
        </div>

        {tab === "focus" && (
          <div data-tab="focus" className="flex flex-1 flex-col items-center justify-center gap-5 py-6">
            <div className="text-center">
              <p data-phase={phase} className="text-lg font-bold">{phase === "study" ? T.study : phase === "short" ? T.short : T.long}</p>
              <p className="text-sm text-muted-foreground">{fill(T.round, { n: n(Math.min(round + (phase === "study" ? 1 : 0), plan.rounds)), m: n(plan.rounds) })}</p>
            </div>
            <Ring part={focus ? focusLeft / focus.ms : 1} rest={phase !== "study"}><Face text={n(faceLeft(focus ? focusLeft : plan[phase] * 60_000))} dim={!!focus && !focusing} /></Ring>
            <div aria-hidden className="flex gap-1.5">{Array.from({ length: plan.rounds }, (_, i) => <i key={i} className={cn("h-1.5 w-7 rounded-full", i < round ? "bg-foreground" : "bg-muted")} />)}</div>
            <div className="flex flex-wrap justify-center gap-2">
              {go(focusing, !!focus)}
              {focus ? (phase === "study" ? side(T.done, <Check className="size-4" />, () => finish(focus, false)) : side(T.skip, <SkipForward className="size-4" />, () => finish(focus, false))) : phase !== "study" && side(T.skip, <SkipForward className="size-4" />, () => setS((o) => ({ ...o, next: after(o.next, o.plan) })))}
              {!focus && (round > 0 || phase !== "study") && side(T.again, <RotateCcw className="size-4" />, zero.focus)}
            </div>
            <label className="w-full max-w-sm text-sm font-semibold">
              {T.label}
              <Input className="mt-1.5" value={s.label} maxLength={120} placeholder={T.labelPh} onChange={(e) => { const label = e.target.value; setS((o) => ({ ...o, label, focus: o.focus && { ...o.focus, label: label.trim() } })); }} />
            </label>
          </div>
        )}

        {tab === "watch" && (
          <div data-tab="watch" className="flex flex-1 flex-col items-center justify-center gap-7 py-10">
            <Face text={n(face(at(watch.run), true))} big dim={!!watch.run && !watching} />
            <div className="flex flex-wrap justify-center gap-2">
              {go(watching, !!watch.run)}
              {side(T.lap, <Flag className="size-4" />, lap, !watching)}
              {side(T.reset, <RotateCcw className="size-4" />, zero.watch, !watch.run)}
            </div>
            {rows.length > 0 && (
              <div className="w-full max-w-md">
                <ol className="nd-scroll-thin max-h-72 overflow-y-auto rounded-2xl border border-border text-sm">
                  {rows.map((r, i) => (
                    <li key={rows.length - i} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-t border-border px-4 py-2.5 tabular-nums first:border-0">
                      <span className="text-muted-foreground">{T.lap} {n(rows.length - i)}{r.mark && <b className={cn("ml-2 text-xs", r.mark === "fast" ? "text-success" : "text-danger")}>{T[r.mark]}</b>}</span>
                      <span>+{n(face(r.split, true))}</span>
                      <b className="min-w-16 text-right font-semibold">{n(face(r.total, true))}</b>
                    </li>
                  ))}
                </ol>
                <button type="button" onClick={() => void navigator.clipboard.writeText(rows.map((r, i) => `${T.lap} ${rows.length - i}\t+${face(r.split, true)}\t${face(r.total, true)}`).reverse().join("\n")).then(() => toast(L.copied), () => toast(L.failed))} className="ml-auto mt-2 flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted"><Copy className="size-4" /> {T.copyLaps}</button>
              </div>
            )}
          </div>
        )}

        {tab === "timer" && (
          <div data-tab="timer" className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
            <Ring part={timer.over ? 0 : timer.run ? timerLeft / timer.ms : 1}>{timer.over ? <p role="alert" className="font-display text-3xl font-bold text-danger">{T.over}</p> : <Face text={n(faceLeft(timer.run ? timerLeft : timer.set))} dim={!!timer.run && !timing} />}</Ring>
            {!timer.run && (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-end gap-2">
                  {([["m", Math.floor(timer.set / 60_000), 600, T.min], ["s", Math.floor(timer.set / 1000) % 60, 59, T.sec]] as const).map(([k, v, max, name]) => (
                    <label key={k} className="text-center text-xs text-muted-foreground">
                      <input data-set={k} type="number" inputMode="numeric" min={0} max={max} value={String(v)} onFocus={(e) => e.target.select()} onChange={(e) => { const x = Math.max(0, Math.min(max, Math.floor(+e.target.value) || 0)); setTimer({ over: false, set: k === "m" ? x * 60_000 + (timer.set % 60_000) : Math.floor(timer.set / 60_000) * 60_000 + x * 1000 }); }} className={cn(cell, "w-22 text-center text-lg font-semibold lg:text-lg")} />
                      <span className="mt-1 block">{name}</span>
                    </label>
                  ))}
                </div>
                <div role="group" aria-label={T.presets} className="flex flex-wrap justify-center gap-1.5">
                  {[5, 10, 15, 25, 30, 60, 100, 150, 180].map((m) => <button key={m} type="button" aria-pressed={timer.set === m * 60_000} onClick={() => setTimer({ set: m * 60_000, over: false })} className={cn(chip, "px-3 lg:min-h-9")}>{fill(T.m, { m: n(m) })}</button>)}
                </div>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {timing ? go(true, true) : main(timer.run ? T.resume : timer.over ? T.again : T.start, <Play className="size-5" />, press.timer, !timer.run && !timer.set)}
              {timer.run && side(T.plus, <Plus className="size-4" />, () => setTimer({ ms: timer.ms + 60_000 }))}
              {(timer.run || timer.over) && side(T.reset, <RotateCcw className="size-4" />, zero.timer)}
            </div>
          </div>
        )}
        <p className="pb-1 text-center text-xs leading-relaxed text-muted-foreground"><span className="max-lg:hidden">{T.keys}<br /></span>{T.safe}</p>
      </section>

      <aside className={cn("mt-4 flex min-w-0 flex-col gap-4 lg:mt-0", !ready && "invisible")}>
        {tab === "focus" && (
          <section data-today className={cn(card, "p-5")}>
            <h2 className="text-sm font-medium text-muted-foreground">{T.todayIs}</h2>
            <p className="font-display text-3xl font-bold">{length(sums[6] ?? 0)}</p>
            {done.length ? (
              <ul className="nd-scroll-thin mt-2 max-h-40 overflow-y-auto text-sm">
                {done.map((x) => <li key={x.at} className="flex items-center gap-2 border-t border-border py-2 first:border-0"><span className="min-w-0 flex-1 truncate">{x.label || T.free}</span>{x.sent && <Check aria-label={T.inPlan} className="size-4 text-success" />}<b className="font-semibold tabular-nums">{length(x.seconds)}</b></li>)}
              </ul>
            ) : <p className="mt-1 text-sm text-muted-foreground">{T.none_}</p>}
            {sums.some(Boolean) && (
              <>
                <h3 className="mt-3 text-sm font-semibold">{T.week}</h3>
                <ol className="mt-2 grid grid-cols-7 gap-2 text-center text-xs">
                  {week.map((d, i) => (
                    <li key={d} title={length(sums[i])} className="flex flex-col items-center gap-1">
                      <span className="tabular-nums text-muted-foreground">{sums[i] ? n(Math.round(sums[i] / 60)) : ""}</span>
                      <span className="flex h-16 w-full items-end justify-center border-b border-border"><i className="w-4 rounded-t bg-pager" style={{ height: `${sums[i] ? Math.max(4, (sums[i] / most) * 100) : 0}%` }} /></span>
                      <span className={cn("text-muted-foreground", i === 6 && "font-bold text-foreground")}>{T.days.split("|")[weekday(d)]}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <div className="mt-4 border-t border-border pt-3 text-sm">
              {me ? (
                <>
                  <Switch on={s.keep} label={T.keep} onChange={(keep) => setS((o) => ({ ...o, keep }))} />
                  <Link href={`/${locale}/study/planner`} className="mt-1 inline-flex min-h-10 items-center font-semibold underline-offset-4 hover:underline">{T.plan}</Link>
                </>
              ) : account.status === "ready" && <p className="text-muted-foreground">{T.guest} <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/tools/daily/timer`)}`} className="font-semibold text-foreground underline underline-offset-4">{T.login}</Link></p>}
            </div>
          </section>
        )}
        {tab === "focus" && (
          <section data-plan className={cn(card, "p-5")}>
            <h2 className="mb-2 font-bold">{T.plans}</h2>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PLANS) as PlanKey[]).map((k) => <button key={k} type="button" aria-pressed={!mine && own === k} onClick={() => { setMine(false); setPlan({ ...PLANS[k] }); }} className={chip}>{T[k]}</button>)}
              <button type="button" aria-pressed={mine || !own} onClick={() => setMine(true)} className={chip}>{T.own}</button>
            </div>
            {(mine || !own) && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {([["study", T.studyMin], ["short", T.shortMin], ["long", T.longMin], ["rounds", T.rounds]] as const).map(([k, name]) => (
                  <label key={k} className={cn("flex flex-col justify-between gap-1 text-xs font-medium text-muted-foreground", k === "rounds" && "col-span-2")}>{name}
                    <select data-plan-set={k} value={plan[k]} onChange={(e) => setPlan({ ...plan, [k]: +e.target.value })} className={cn(cell, "w-full text-foreground")}>
                      {Array.from({ length: LIMITS[k][1] - LIMITS[k][0] + 1 }, (_, i) => LIMITS[k][0] + i).filter((v) => k !== "study" || v % 5 === 0 || v === plan.study).map((v) => <option key={v} value={v}>{k === "rounds" ? n(v) : fill(T.m, { m: n(v) })}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </section>
        )}
        {tab !== "watch" && (
          <section data-settings className={cn(card, "flex flex-col gap-3 p-5")}>
            <h2 className="font-bold">{T.settings}</h2>
            {tab === "focus" ? <Switch on={s.auto} label={T.auto} onChange={(auto) => setS((o) => ({ ...o, auto }))} /> : <Switch on={timer.warn} label={T.warn} onChange={(warn) => setTimer({ warn })} />}
            <Switch on={s.tell} label={T.tell} onChange={(on) => void askTell(on)} />
            <div><p className="mb-1.5 text-sm font-medium">{T.sound}</p><Pick label={T.sound} value={s.bell} options={[["bell", T.bell], ["beep", T.beep], ["none", T.none]]} onChange={(bell) => { setS((o) => ({ ...o, bell })); ring(bell, 1); }} /></div>
            {tab === "focus" && <div><p className="mb-1.5 text-sm font-medium">{T.hush}</p><Pick label={T.hush} value={s.hush} options={[["none", T.none], ["soft", T.soft], ["deep", T.deep_]]} onChange={(k) => { wake(); setS((o) => ({ ...o, hush: k })); }} /></div>}
          </section>
        )}
      </aside>
    </div>
  );
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center gap-3 text-left text-sm font-medium lg:min-h-9">
      <span className="flex-1">{label}</span>
      <span aria-hidden className={cn("flex h-6 w-10 shrink-0 rounded-full p-0.5 transition", on ? "justify-end bg-foreground" : "bg-muted-foreground/40")}><i className="size-5 rounded-full bg-background" /></span>
    </button>
  );
}

/** Each figure has its own place, so the time doesn't shake as it changes. */
function Face({ text, big, dim }: { text: string; big?: boolean; dim?: boolean }) {
  return (
    <p role="timer" aria-label={text} data-face={text} className={cn("whitespace-nowrap text-center font-display font-bold leading-none tabular-nums transition-opacity", big ? "text-6xl sm:text-8xl [:fullscreen_&]:text-[14vw]" : "text-5xl sm:text-6xl [:fullscreen_&]:text-[11vh]", dim && "opacity-50")}>
      {[...text].map((c, i) => <span key={i} aria-hidden className={cn("inline-block text-center", /\p{Nd}/u.test(c) ? "w-[0.62em]" : "w-[0.3em]")}>{c}</span>)}
    </p>
  );
}

function Ring({ part, rest, children }: { part: number; rest?: boolean; children: ReactNode }) {
  const round = 2 * Math.PI * 46;
  return (
    <div className="relative grid size-56 place-items-center sm:size-60 [:fullscreen_&]:size-[52vh]">
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r="46" fill="none" strokeWidth="4" className="stroke-muted" />
        <circle cx="50" cy="50" r="46" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - Math.max(0, Math.min(1, part)))} className={cn(part <= 0 && "opacity-0", rest ? "stroke-success" : "stroke-foreground")} />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
