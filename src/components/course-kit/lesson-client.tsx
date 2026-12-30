"use client";

import { CheckCircle2, Circle, LogIn, RotateCcw } from "@/components/icons";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { isRight, kindOf, type Answer, type Question } from "@/lib/ict/questions";
import { readKey } from "@/lib/course-kit/kit";
import { cn } from "@/lib/utils";

import { useAutoNext } from "./blocks-client";
import { useCourseMe } from "./me";
import { QuestionCard } from "./question";
import { useKit } from "./kit-context";

type Saved = { answers: (Answer | null)[]; at: string };
const LOCAL = (lesson: string) => `${readKey(lesson)?.kit.store ?? "nd.ict"}.check.${lesson}`;
function readLocal(lesson: string, n: number): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL(lesson)) ?? "null") as Saved | null;
    return v && Array.isArray(v.answers) && v.answers.length === n ? v : null;
  } catch {
    return null;
  }
}
function writeLocal(lesson: string, v: Saved | null) {
  try {
    if (v) localStorage.setItem(LOCAL(lesson), JSON.stringify(v));
    else localStorage.removeItem(LOCAL(lesson));
  } catch {}
}

/**
 * The lesson's knowledge check, one question at a time. The last attempt's answers stay marked after
 * a reload (from the account, or this browser for guests); "try again" starts a fresh attempt, and
 * every attempt is kept and shown (count, best, latest, the last few scores).
 */
export function KnowledgeCheck({ checks, lesson, L, locale, bare }: { checks: Question[]; lesson?: string; L: IctLabels; locale: string; /** Inside a card that already has the title (LessonTests). */ bare?: boolean }) {
  const num = (n: number) => formatNumber(n, locale as Locale);
  const kit = useKit();
  const { me, record, loading } = useCourseMe();
  const { status, user } = useAccount();
  const Q = L.qs;
  const server = lesson ? me?.lessons[lesson] : undefined;
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => checks.map(() => null));
  const [restored, setRestored] = useState(false);
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0);
  const [at, setAt] = useState(0);
  const goOn = useAutoNext(checks.length, setAt);

  // Bring back the last attempt once (the account's, else this browser's).
  useEffect(() => {
    if (restored || !lesson || loading) return;
    const fromServer = server?.answers && Array.isArray(server.answers) && server.answers.length === checks.length ? (server.answers as (Answer | null)[]) : null;
    // An answer to a question that has been changed since is left out.
    const prev = (fromServer ?? readLocal(lesson, checks.length)?.answers)?.map((a, i) => (a && a.kind === kindOf(checks[i]) ? a : null)) ?? null;
    queueMicrotask(() => {
      setRestored(true);
      if (prev && prev.some(Boolean)) {
        setAnswers(prev);
        setSent(prev.every(Boolean));
        setRound((r) => r + 1);
        const firstOpen = prev.findIndex((x) => !x);
        setAt(firstOpen >= 0 ? firstOpen : 0);
      }
    });
  }, [restored, lesson, loading, server, checks.length]);

  const results = answers.map((a, i) => (a ? isRight(checks[i], a) : null));
  const answered = answers.filter(Boolean).length;
  const score = results.filter((r) => r === true).length;
  const all = answered === checks.length;

  const onResult = (i: number) => (right: boolean, answer: Answer) => {
    goOn(right, i);
    setAnswers((x) => {
      const next = x.map((v, j) => (j === i ? answer : v));
      if (lesson) writeLocal(lesson, { answers: next, at: new Date().toISOString() });
      return next;
    });
  };
  const submit = async () => {
    setSent(true);
    if (!lesson) return;
    await record(lesson, { score, total: checks.length, answers, ...(score / checks.length >= 0.6 ? { done: true } : {}) });
  };
  const auto = all && !sent && !!me && !!lesson;
  useEffect(() => {
    if (auto) queueMicrotask(() => void submit());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  const reset = () => {
    setAnswers(checks.map(() => null));
    setSent(false);
    setRound((r) => r + 1);
    setAt(0);
    if (lesson) writeLocal(lesson, null);
  };

  const history = (server?.history ?? []) as { s: number; t: number; at: string }[];
  const tries = server?.tries ?? 0;

  const Box = bare ? "div" : "section";
  return (
    <Box {...(bare ? {} : { className: "not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-6", "aria-labelledby": "ict-check" })}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {!bare && (
            <h2 id="ict-check" className="mb-1 text-lg font-bold">
              {L.check}
            </h2>
          )}
          <p className="text-sm text-muted-foreground">{L.checkText}</p>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-bold tabular-nums">
          {num(answered)}/{num(checks.length)}
        </span>
      </div>

      {tries > 0 && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-border">
          <div className="grid grid-cols-3 divide-x divide-border text-center">
            {(
              [
                [Q.attempts, num(tries)],
                [Q.best, `${num(server?.best ?? 0)}/${num(server?.total || checks.length)}`],
                [Q.latest, `${num(server?.last ?? 0)}/${num(server?.total || checks.length)}`],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="px-2 py-2.5">
                <p className="font-display text-lg font-bold tabular-nums">{v}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">{k}</p>
              </div>
            ))}
          </div>
          {history.length > 0 && (
            <div className="flex items-end gap-1 border-t border-border bg-muted/40 px-3 pb-2 pt-3" aria-label={Q.history}>
              {history.slice(-12).map((h, i) => {
                const pct = h.t ? h.s / h.t : 0;
                return (
                  <span key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${num(h.s)}/${num(h.t)}`}>
                    <span className="flex h-10 w-full max-w-6 items-end overflow-hidden rounded-md bg-muted">
                      <span className={cn("block w-full rounded-md", pct >= 0.8 ? "bg-success" : pct >= 0.6 ? "bg-warning" : "bg-danger")} style={{ height: `${Math.max(8, pct * 100)}%` }} />
                    </span>
                    <span className="text-[9px] font-semibold tabular-nums text-muted-foreground">{num(i + 1 + Math.max(0, history.length - 12))}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* One question at a time, previous / next (all stay mounted, so answers are kept). */}
      <div className="mt-3" key={round}>
        <nav className="nd-scroll-thin -mx-2 mb-2 flex gap-1.5 overflow-x-auto p-2" aria-label={L.check}>
          {checks.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setAt(i)}
              aria-current={at === i ? "step" : undefined}
              aria-label={num(i + 1)}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums transition",
                results[i] === true ? "bg-success text-background" : results[i] === false ? "bg-danger text-background" : "bg-muted",
                at === i && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
              )}
            >
              {num(i + 1)}
            </button>
          ))}
        </nav>
        {checks.map((c, i) => (
          <div key={i} hidden={at !== i}>
            <QuestionCard q={c} n={num(i + 1)} seed={`${lesson ?? "x"}:${i}`} Q={Q} onResult={onResult(i)} initial={answers[i]} />
          </div>
        ))}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setAt((x) => Math.max(0, x - 1))} disabled={at === 0} className="inline-flex h-10 items-center gap-1 rounded-full bg-muted px-4 text-sm font-semibold disabled:opacity-40">
            {Q.prev}
          </button>
          <span className="text-sm font-semibold tabular-nums text-muted-foreground">
            {num(at + 1)}/{num(checks.length)}
          </span>
          <button
            type="button"
            onClick={() => setAt((x) => Math.min(checks.length - 1, x + 1))}
            disabled={at === checks.length - 1}
            className={cn("inline-flex h-10 items-center gap-1 rounded-full px-4 text-sm font-semibold disabled:opacity-40", results[at] !== null ? "bg-go text-white" : "bg-muted")}
          >
            {Q.next}
          </button>
        </div>
      </div>

      {all && (
        <div className={cn("mt-4 flex flex-wrap items-center gap-3 rounded-2xl p-4", score / checks.length >= 0.6 ? "bg-success-soft" : "bg-warning-soft")}>
          <div className="mr-auto">
            <p className="font-display text-2xl font-bold tabular-nums">{L.scoreN.replace("{s}", num(score)).replace("{t}", num(checks.length))}</p>
            <p className="text-sm">{score === checks.length ? Q.perfect : score / checks.length >= 0.6 ? Q.passed : Q.tryMore}</p>
          </div>
          <button type="button" onClick={reset} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
            <RotateCcw className="size-4" /> {Q.retake}
          </button>
        </div>
      )}
      {!all && answered > 0 && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={reset} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted">
            <RotateCcw className="size-4" /> {Q.startOver}
          </button>
        </div>
      )}
      {status === "ready" && !user && lesson && (
        <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}${kit.path}`)}`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline">
          <LogIn className="size-4" /> {L.loginToSave}
        </Link>
      )}
    </Box>
  );
}

/** "Mark as done" and the lesson's saved status. */
export function LessonDone({ lesson, L }: { lesson: string; L: IctLabels }) {
  const { me, record } = useCourseMe();
  const [busy, setBusy] = useState(false);
  if (!me?.enrolled) return null;
  const done = me.lessons[lesson]?.done;
  return done ? (
    <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-success-soft px-4 text-sm font-semibold text-success">
      <CheckCircle2 className="size-4" /> {L.done}
    </span>
  ) : (
    <button type="button" disabled={busy} onClick={async () => (setBusy(true), await record(lesson, { done: true }), setBusy(false))} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
      <Circle className="size-4" /> {L.markDone}
    </button>
  );
}

/** A tick next to a lesson in lists, once the progress has loaded. */
export function LessonTick({ lesson }: { lesson: string }) {
  const { me } = useCourseMe();
  const s = me?.lessons[lesson];
  if (!s) return null;
  return s.done ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="শেষ" /> : <span className="size-2 shrink-0 rounded-full bg-warning" aria-label="শুরু করেছ" />;
}
