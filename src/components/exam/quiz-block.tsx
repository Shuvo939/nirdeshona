"use client";

import { InlineText } from "@/components/content/math";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleHelp, ExternalLink, Loader2, RotateCcw, X, XCircle } from "@/components/icons";
import { useState, type ReactNode } from "react";

import { drawRound, drawSome, type QuizPayload, type QuizQuestion, type QuizResult } from "@/lib/quiz/syntax";
import { cn } from "@/lib/utils";

export type QuizLabels = {
  badge: string;
  questions: string;
  start: string;
  next: string;
  prev: string;
  submit: string;
  of: string;
  multi: string;
  score: string;
  correct: string;
  wrong: string;
  skipped: string;
  explanation: string;
  retry: string;
  full: string;
  failed: string;
  answered: string;
  true: string;
  false: string;
};

type Round = { questions: QuizQuestion[] };

/**
 * A short quiz from a practice exam, inside an article or an iframe. Questions are drawn when the
 * reader presses Start (a fresh set each round in Random mode); answers are checked on the server.
 */
export function QuizBlock({
  quiz,
  stems,
  labels: L,
  fullHref,
  external,
  digits,
}: {
  quiz: QuizPayload;
  stems: Record<string, ReactNode>;
  labels: QuizLabels;
  fullHref: string;
  /** In an iframe: links open in a new tab. */
  external?: boolean;
  digits: "bn" | "en";
}) {
  const [round, setRound] = useState<Round | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const n = (v: number | string) => (digits === "bn" ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const optText = (type: string, text: string) => (type === "true_false" && (text === "true" || text === "false") ? L[text] : text);
  const count = quiz.drawCount && quiz.drawCount < quiz.questions.length ? quiz.drawCount : quiz.questions.length;
  const linkProps = external ? { target: "_blank", rel: "noopener" } : {};

  function start() {
    const qs = drawRound(quiz.questions, quiz.drawCount).map((q) => (quiz.shuffleOptions && q.type !== "true_false" ? { ...q, options: drawSome(q.options, null) } : q));
    setRound({ questions: qs });
    setIdx(0);
    setAnswers({});
    setResult(null);
    setError(false);
  }

  function choose(q: QuizQuestion, id: string) {
    setAnswers((a) => {
      const cur = a[q.id] ?? [];
      if (q.type === "mcq_multi") return { ...a, [q.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
      return { ...a, [q.id]: [id] };
    });
  }

  async function submit() {
    if (!round) return;
    setBusy(true);
    setError(false);
    const body = { answers: Object.fromEntries(round.questions.map((q) => [q.id, answers[q.id] ?? []])) };
    const res = await fetch(`/api/quiz/${quiz.examId}/check`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    setResult(await res.json());
  }

  const shell = (children: ReactNode) => (
    <section className="nd-ex not-prose my-6 overflow-hidden rounded-3xl border border-border bg-card shadow-soft" aria-label={quiz.title}>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-background">
          <CircleHelp className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted-foreground">{L.badge}</p>
          <p className="truncate font-semibold leading-snug">{quiz.title}</p>
        </div>
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );

  // Start screen
  if (!round) {
    return shell(
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{L.questions.replace("{n}", n(count))}</p>
        <button type="button" onClick={start} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
          {L.start} <ArrowRight className="size-4" />
        </button>
      </div>,
    );
  }

  // Result
  if (result) {
    const pct = result.max > 0 ? Math.max(0, Math.round((result.score / result.max) * 100)) : 0;
    const byId = new Map(result.items.map((i) => [i.id, i]));
    return shell(
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-muted/60 p-4">
          <p className="font-display text-3xl font-bold tabular-nums">
            {n(result.score)}
            <span className="text-lg font-normal text-muted-foreground">/{n(result.max)}</span>
          </p>
          <div className="min-w-32 flex-1">
            <p className="text-sm font-semibold">
              {L.score} · {n(pct)}%
            </p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-background">
              <div className="h-full rounded-full bg-foreground" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
        <ol className="flex flex-col gap-3">
          {round.questions.map((q, i) => {
            const r = byId.get(q.id);
            const mine = answers[q.id] ?? [];
            return (
              <li key={q.id} className="rounded-2xl border border-border p-3 sm:p-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
                  {r?.correct ? <CheckCircle2 className="size-4 text-success" /> : r?.answered ? <XCircle className="size-4 text-danger" /> : <CircleHelp className="size-4 text-muted-foreground" />}
                  <span className={r?.correct ? "text-success" : r?.answered ? "text-danger" : "text-muted-foreground"}>
                    {n(i + 1)}. {r?.correct ? L.correct : r?.answered ? L.wrong : L.skipped}
                  </span>
                </p>
                <div className="text-[0.95rem]">{stems[q.id]}</div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {q.options.map((o) => {
                    const right = r?.correctIds.includes(o.id);
                    const picked = mine.includes(o.id);
                    return (
                      <li key={o.id} className={cn("flex items-start gap-2 rounded-xl px-3 py-2 text-sm", right ? "bg-success-soft" : picked ? "bg-danger-soft" : "bg-muted/40")}>
                        <span className="mt-0.5 shrink-0">{right ? <Check className="size-4 text-success" /> : picked ? <X className="size-4 text-danger" /> : <span className="block size-4" />}</span>
                        <span className="min-w-0 break-words">{optText(q.type, o.text)}</span>
                      </li>
                    );
                  })}
                </ul>
                {r?.explanation && (
                  <p className="mt-2 whitespace-pre-line rounded-xl bg-muted/60 px-3 py-2 text-sm">
                    <b>{L.explanation}:</b> <InlineText text={r.explanation} />
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={start} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-5 font-semibold">
            <RotateCcw className="size-4" /> {L.retry}
          </button>
          <a href={fullHref} {...linkProps} className="nd-quiz-cta inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
            {L.full} {external && <ExternalLink className="size-4" />}
          </a>
        </div>
      </div>,
    );
  }

  // A question
  const q = round.questions[idx];
  const mine = answers[q.id] ?? [];
  const last = idx === round.questions.length - 1;
  const done = round.questions.filter((x) => (answers[x.id] ?? []).length > 0).length;
  return shell(
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span>{L.of.replace("{i}", n(idx + 1)).replace("{n}", n(round.questions.length))}</span>
          <span>{L.answered.replace("{n}", n(done))}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-foreground transition-all" style={{ width: `${((idx + 1) / round.questions.length) * 100}%` }} />
        </div>
      </div>
      <div className="text-[1.02rem]">{stems[q.id]}</div>
      {q.type === "mcq_multi" && <p className="-mt-2 text-xs text-muted-foreground">{L.multi}</p>}
      <div role={q.type === "mcq_multi" ? "group" : "radiogroup"} className="flex flex-col gap-2">
        {q.options.map((o) => {
          const on = mine.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              role={q.type === "mcq_multi" ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => choose(q, o.id)}
              className={cn("flex min-h-11 items-start gap-3 rounded-2xl border px-4 py-2.5 text-left text-[0.95rem] transition", on ? "border-foreground bg-muted/70 font-semibold" : "border-border hover:bg-muted/40")}
            >
              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center border-2", q.type === "mcq_multi" ? "rounded-md" : "rounded-full", on ? "border-foreground bg-foreground text-background" : "border-border")}>
                {on && <Check className="size-3" />}
              </span>
              <span className="min-w-0 break-words">{optText(q.type, o.text)}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{L.failed}</p>}
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setIdx(idx - 1)} disabled={idx === 0} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 font-semibold disabled:opacity-40">
          <ArrowLeft className="size-4" /> <span className="max-sm:sr-only">{L.prev}</span>
        </button>
        {last ? (
          <button type="button" onClick={submit} disabled={busy} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {L.submit}
          </button>
        ) : (
          <button type="button" onClick={() => setIdx(idx + 1)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
            {L.next} <ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </div>,
  );
}
