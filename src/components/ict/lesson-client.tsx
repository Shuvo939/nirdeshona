"use client";

import { CheckCircle2, ChevronLeft, ChevronRight, Circle, LogIn, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Question } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { useIctMe } from "./me";
import { QuestionCard } from "./question";

/**
 * The lesson's knowledge check: every kind of question, each checked at once with its explanation;
 * the first try of each counts for the score, saved for signed-in students (60 % marks the lesson done).
 */
export function KnowledgeCheck({ checks, lesson, L, locale }: { checks: Question[]; lesson?: string; L: IctLabels; locale: string }) {
  const num = (n: number) => formatNumber(n, locale as Locale);
  const { me, record } = useIctMe();
  const [results, setResults] = useState<(boolean | null)[]>(() => checks.map(() => null));
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0);
  const [at, setAt] = useState(0);
  const answered = results.filter((r) => r !== null).length;
  const score = results.filter((r) => r === true).length;
  const all = answered === checks.length;
  const saved = lesson ? me?.lessons[lesson] : undefined;
  const Q = L.qs;

  const onResult = (i: number) => (right: boolean) => {
    setResults((x) => x.map((v, j) => (j === i ? right : v)));
  };
  const submit = async () => {
    setSent(true);
    if (!lesson) return;
    await record(lesson, { score, total: checks.length, ...(score / checks.length >= 0.6 ? { done: true } : {}) });
  };
  // Saved automatically once every question has a first answer.
  const auto = all && !sent && !!me && !!lesson;
  useEffect(() => {
    if (auto) queueMicrotask(() => void submit());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  return (
    <section className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-6" aria-labelledby="ict-check">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="ict-check" className="text-lg font-bold">
            {L.check}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{L.checkText}</p>
        </div>
        <div className="flex items-center gap-3 sm:block sm:text-right">
          <p className="order-2 text-xs font-semibold tabular-nums text-muted-foreground sm:order-none">{Q.progressN.replace("{a}", num(answered)).replace("{t}", num(checks.length))}</p>
          <div className="flex min-w-0 flex-1 gap-0.5 sm:ml-auto sm:mt-1 sm:w-32 sm:flex-none" aria-hidden>
            {results.map((r, i) => (
              <span key={i} className={cn("h-1.5 min-w-0 flex-1 rounded-full", r === null ? "bg-muted" : r ? "bg-success" : "bg-danger")} />
            ))}
          </div>
        </div>
      </div>
      {saved && saved.total > 0 && (
        <p className="mt-2 text-xs font-semibold text-muted-foreground">
          {L.scoreN.replace("{s}", num(saved.best)).replace("{t}", num(saved.total))} · {num(saved.tries)}×
        </p>
      )}
      {/* One question at a time, previous / next (all stay mounted, so answers are kept). */}
      <div className="mt-4" key={round}>
        <nav className="nd-scroll-thin -mx-2 mb-2 flex gap-1.5 overflow-x-auto p-2" aria-label={L.check}>
          {checks.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setAt(i)}
              aria-current={at === i ? "step" : undefined}
              aria-label={`${i + 1}`}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums transition",
                results[i] === true ? "bg-success text-white" : results[i] === false ? "bg-danger text-white" : "bg-muted",
                at === i && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
              )}
            >
              {num(i + 1)}
            </button>
          ))}
        </nav>
        {checks.map((c, i) => (
          <div key={i} hidden={at !== i}>
            <QuestionCard q={c} n={num(i + 1)} seed={`${lesson ?? "x"}:${i}`} Q={Q} onResult={onResult(i)} />
          </div>
        ))}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setAt((x) => Math.max(0, x - 1))} disabled={at === 0} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold disabled:opacity-40">
            <ChevronLeft className="size-4" /> {Q.prev}
          </button>
          <span className="text-sm font-semibold tabular-nums text-muted-foreground">
            {num(at + 1)}/{num(checks.length)}
          </span>
          <button
            type="button"
            onClick={() => setAt((x) => Math.min(checks.length - 1, x + 1))}
            disabled={at === checks.length - 1}
            className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-40", results[at] !== null ? "bg-foreground text-background" : "bg-muted")}
          >
            {Q.next} <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {all && (
          <p className="mr-auto text-lg font-bold">
            {L.scoreN.replace("{s}", num(score)).replace("{t}", num(checks.length))}
            {sent && me && <span className="ml-2 text-sm font-semibold text-success">✓ {Q.saved}</span>}
          </p>
        )}
        {all && (
          <button type="button" onClick={() => (setResults(checks.map(() => null)), setSent(false), setRound((r) => r + 1), setAt(0))} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
            <RotateCcw className="size-4" /> {L.retry}
          </button>
        )}
        {!me && lesson && (
          <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/ict`)}`} className="inline-flex items-center gap-1.5 text-sm font-semibold underline">
            <LogIn className="size-4" /> {L.loginToSave}
          </Link>
        )}
      </div>
    </section>
  );
}

/** "Mark as done" and the lesson's saved status. */
export function LessonDone({ lesson, L }: { lesson: string; L: IctLabels }) {
  const { me, record } = useIctMe();
  const [busy, setBusy] = useState(false);
  if (!me) return null;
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
  const { me } = useIctMe();
  const s = me?.lessons[lesson];
  if (!s) return null;
  return s.done ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="শেষ" /> : <span className="size-2 shrink-0 rounded-full bg-warning" aria-label="শুরু করেছ" />;
}

/** "3/7 lessons" for a chapter card. */
export function ChapterMeter({ keys, L }: { keys: string[]; L: IctLabels }) {
  const { me } = useIctMe();
  if (!me) return null;
  const d = keys.filter((k) => me.lessons[k]?.done).length;
  return (
    <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full bg-success" style={{ width: `${(d / keys.length) * 100}%` }} />
      </span>
      {L.doneN.replace("{d}", String(d)).replace("{t}", String(keys.length))}
    </span>
  );
}
