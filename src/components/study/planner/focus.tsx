"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { focusAction } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { Pause, Play, Timer } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { duration, plannerText } from "@/lib/i18n/planner";
import { cn } from "@/lib/utils";

import { card, digits, main, Pick, quiet } from "./parts";

/*
 * The study timer. It lives in this browser (localStorage), goes by the clock, and so survives a
 * reload or a locked phone. Only finished stretches of a minute or more are sent to the server.
 */

const KEY = "nd.focus";
type Ref = { kind: "session" | "task"; id: string };
export type FocusFor = { ref: Ref; title: string; minutes: number };
type Run = { phase: "study" | "break"; startedAt: number; pausedAt: number | null; /** Seconds lost in pauses. */ paused: number; seconds: number; label: string | null; ref: Ref | null; day: string };

const clock = () => Date.now();
const spent = (r: Run, now: number) => Math.max(0, Math.floor(((r.pausedAt ?? now) - r.startedAt) / 1000 - r.paused));
const breakOf = (seconds: number) => (seconds >= 45 * 60 ? 10 : 5);

function load(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? "null") as Run | null;
    // Left running since yesterday: nobody studied all that time.
    return r && clock() - r.startedAt < 12 * 3_600_000 ? r : null;
  } catch {
    return null;
  }
}
function keep(r: Run | null) {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: it still runs on this page */
  }
}

export function FocusTimer({ lang, today, wanted, onTaken, onSaved, off }: { lang: Locale; today: string; wanted: FocusFor | null; onTaken: () => void; onSaved: () => void; /** The guest's sample: starting asks them to log in. */ off?: () => void }) {
  const T = plannerText(lang);
  const F = T.focus;
  const [run, setRun] = useState<Run | null>(null);
  const [now, setNow] = useState(0);
  const [minutes, setMinutes] = useState(25);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLElement>(null);
  const sending = useRef(false);

  const put = useCallback((r: Run | null) => {
    keep(r);
    setNow(clock());
    setRun(r);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      const r = load();
      if (r) put(r);
    });
  }, [put]);
  useEffect(() => {
    if (!run || run.pausedAt !== null) return;
    const t = window.setInterval(() => setNow(clock()), 1000);
    return () => window.clearInterval(t);
  }, [run]);
  useEffect(() => {
    if (wanted) box.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [wanted]);

  const done = run ? Math.min(run.seconds, spent(run, now)) : 0;
  const left = run ? run.seconds - done : 0;

  function begin() {
    if (off) return off();
    const m = wanted?.minutes ?? minutes;
    setError(null);
    put({ phase: "study", startedAt: clock(), pausedAt: null, paused: 0, seconds: m * 60, label: wanted?.title ?? null, ref: wanted?.ref ?? null, day: today });
    onTaken();
  }

  const finish = useCallback(
    async (r: Run, whole: boolean) => {
      if (sending.current) return;
      const seconds = Math.min(r.seconds, spent(r, clock()));
      if (seconds < 60) {
        toast(F.short);
        return put(null);
      }
      sending.current = true;
      setBusy(true);
      setError(null);
      const res = await focusAction({ seconds, label: r.label?.slice(0, 200) ?? null, ref: r.ref, day: r.day, finished: whole }).catch(() => ({ error: "failed" as string | undefined }));
      sending.current = false;
      setBusy(false);
      // Not sent (no internet): the time stays here, to send again.
      if (res.error) {
        setError(T.errors[res.error] ?? T.errors.failed);
        return put(res.error === "failed" ? { ...r, pausedAt: r.pausedAt ?? clock() } : null);
      }
      toast(F.saved.replace("{t}", duration(Math.floor(seconds / 60), lang)));
      put(whole ? { phase: "break", startedAt: clock(), pausedAt: null, paused: 0, seconds: breakOf(r.seconds) * 60, label: null, ref: null, day: r.day } : null);
      onSaved();
    },
    [F, T, lang, onSaved, put],
  );

  // The end of the time, also when it came while the page was closed.
  const over = !!run && left <= 0 && run.pausedAt === null;
  useEffect(() => {
    if (!over || !run) return;
    const t = window.setTimeout(() => {
      navigator.vibrate?.([200, 100, 200]);
      if (run.phase === "break") put(null);
      else void finish(run, true);
    }, 0);
    return () => window.clearTimeout(t);
  }, [over, run, put, finish]);

  const mm = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section ref={box} className={card} data-focus={run ? run.phase : "idle"}>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Timer className="size-5" /> {run?.phase === "break" ? F.breakTitle : F.title}
      </h2>
      {run ? (
        <div className="mt-3 flex flex-col items-center gap-3 text-center">
          <p className="max-w-full break-words text-sm text-muted-foreground">{run.phase === "break" ? F.breakText.replace("{n}", digits(run.seconds / 60, lang)) : (run.label ?? F.free)}</p>
          <p className="text-5xl font-bold tabular-nums" role="timer" aria-label={`${digits(mm, lang)} ${F.left}`}>
            {digits(mm, lang)}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className={cn("h-full rounded-full", run.phase === "break" ? "bg-success" : "bg-foreground")} style={{ width: `${(done / run.seconds) * 100}%` }} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            {run.phase === "break" ? (
              <button type="button" onClick={() => put(null)} className={quiet}>
                {F.skipBreak}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => put(run.pausedAt === null ? { ...run, pausedAt: clock() } : { ...run, paused: run.paused + (clock() - run.pausedAt) / 1000, pausedAt: null })}
                  className={quiet}
                >
                  {run.pausedAt === null ? <Pause className="size-4" /> : <Play className="size-4" />} {run.pausedAt === null ? F.pause : F.resume}
                </button>
                <button type="button" disabled={busy} onClick={() => void finish(run, false)} className={`${main} min-h-11`}>
                  {F.finish}
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-3">
          <p className="break-words text-sm text-muted-foreground">{wanted ? wanted.title : F.text}</p>
          {!wanted && <Pick label={F.minutes} value={minutes} onChange={setMinutes} options={[15, 25, 45, 60].map((m) => ({ v: m, text: digits(m, lang) }))} />}
          <div className="flex gap-2">
            <button type="button" onClick={begin} className={`${main} flex-1`}>
              <Play className="size-4" /> {F.begin}: {duration(wanted?.minutes ?? minutes, lang)}
            </button>
            {wanted && (
              <button type="button" onClick={onTaken} className={quiet}>
                {T.cancel}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
