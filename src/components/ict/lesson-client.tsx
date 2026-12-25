"use client";

import { Check, CheckCircle2, Circle, LogIn, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import Link from "@/components/ui/link";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Check as CheckQ } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { useIctMe } from "./me";

const LETTERS = ["ক", "খ", "গ", "ঘ"];

/** The lesson's knowledge check: answers are explained at once, the score is saved for signed-in students. */
export function KnowledgeCheck({ checks, lesson, L, locale }: { checks: CheckQ[]; lesson?: string; L: IctLabels; locale: string }) {
  const { me, record } = useIctMe();
  const [picked, setPicked] = useState<(number | null)[]>(() => checks.map(() => null));
  const [sent, setSent] = useState(false);
  const answered = picked.every((p) => p !== null);
  const score = picked.filter((p, i) => p === checks[i].a).length;
  const saved = lesson ? me?.lessons[lesson] : undefined;

  const submit = async () => {
    setSent(true);
    if (!lesson) return;
    await record(lesson, { score, total: checks.length, ...(score / checks.length >= 0.6 ? { done: true } : {}) });
  };

  return (
    <section className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-6" aria-labelledby="ict-check">
      <h2 id="ict-check" className="text-lg font-bold">
        {L.check}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{L.checkText}</p>
      {saved && saved.total > 0 && (
        <p className="mt-2 text-xs font-semibold text-muted-foreground">
          {L.scoreN.replace("{s}", String(saved.best)).replace("{t}", String(saved.total))} · {saved.tries}×
        </p>
      )}
      <ol className="mt-4 flex flex-col gap-4">
        {checks.map((c, i) => {
          const p = picked[i];
          return (
            <li key={i}>
              <p className="font-semibold">
                {i + 1}. {c.q}
              </p>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {c.options.map((o, k) => {
                  const chosen = p === k;
                  const show = p !== null;
                  const right = k === c.a;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={p !== null}
                      onClick={() => setPicked((x) => x.map((v, j) => (j === i ? k : v)))}
                      className={cn(
                        "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-sm transition",
                        !show && "border-border hover:border-foreground/30",
                        show && right && "border-success bg-success-soft",
                        show && chosen && !right && "border-danger bg-danger-soft",
                        show && !chosen && !right && "border-border opacity-60",
                      )}
                    >
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{LETTERS[k]}</span>
                      <span className="flex-1">{o}</span>
                      {show && right && <Check className="size-4 text-success" />}
                      {show && chosen && !right && <X className="size-4 text-danger" />}
                    </button>
                  );
                })}
              </div>
              {p !== null && <p className={cn("mt-2 rounded-xl px-3 py-2 text-sm", p === c.a ? "bg-success-soft" : "bg-muted")}>{c.why}</p>}
            </li>
          );
        })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {answered && (
          <p className="mr-auto text-lg font-bold">
            {L.scoreN.replace("{s}", String(score)).replace("{t}", String(checks.length))}
          </p>
        )}
        {answered && !sent && me && lesson && (
          <button type="button" onClick={submit} className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            {L.submit}
          </button>
        )}
        {answered && (
          <button type="button" onClick={() => (setPicked(checks.map(() => null)), setSent(false))} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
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
