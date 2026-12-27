"use client";

import { BadgeCheck, Bookmark, BookmarkCheck, CheckCircle2, CircleDashed, Clock, Flag, Hourglass, MinusCircle, Repeat, Shuffle, Sparkles, Users, XCircle } from "@/components/icons";
import { useState, useTransition, type ReactNode } from "react";

import { reviseQuestion, toggleQuestionBookmark } from "@/app/actions/practice";
import { humanDuration } from "@/lib/exam/format";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import type { Dict } from "@/lib/i18n/dict";
import type { ResultsText } from "@/lib/i18n/results";
import { cn } from "@/lib/utils";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { openSathi } from "@/components/help/open-sathi";
import Link from "@/components/ui/link";
import { openReport } from "@/components/report/report-dialog";
import { InlineText } from "@/components/content/math";
import type { AnswerResponse } from "@/lib/db/schema";
import { optionLetter, qLang } from "@/lib/exam/labels";

import { GapArea, OrderReview, type GapQuestion } from "./gaps";

export type Outcome = "correct" | "partial" | "wrong" | "skipped" | "pending";

export type ReviewItem = {
  id: string;
  no: string;
  outcome: Outcome;
  score: number | null;
  marks: number;
  timeMs: number;
  flagged: boolean;
  saved: boolean;
  /** The question as text for Disha; null while its mark is awaited. */
  ask: string | null;
  /** Practice on the same chapter. */
  similar: string | null;
  canRevise: boolean;
  parentId: string | null;
  showParent: boolean;
  stem: ReactNode;
  parent: ReactNode | null;
  options: { id: string; text: string; isCorrect?: boolean; picked: boolean; explanation?: string | null }[];
  /** The question's language: option letters and gap labels follow it. */
  lang?: string;
  textAnswer: string | null;
  correctText: string | null;
  /** A written question's model answer, already rendered. */
  model?: ReactNode;
  feedback: string | null;
  explanation: string | null;
  /** Verified past-paper source, e.g. "SSC · Dhaka · 2023". */
  pastPaper?: string | null;
  /** % of all students who got this question right (null = too few answers yet). */
  othersPct: number | null;
  needsReview: boolean;
  /** Waits for credits before the AI marks it. */
  unpaid?: boolean;
  matching: { left: string; picked: string | null; right: string | null }[] | null;
  /** Gap questions: drawn with the student's answers marked in place. */
  gap: { q: GapQuestion; response: AnswerResponse | null; right: string[][]; notes?: string[] | null } | null;
  /** Sentences put in order: the student's order and the right one. */
  order: { options: { id: string; text: string; matchKey: string | null }[]; picked: Record<string, string> | null } | null;
};


export function ResultReview({ items, locale, t, x, loginHref }: { items: ReviewItem[]; locale: Locale; t: Dict["exams"]; x: ResultsText; loginHref: string }) {
  const [filter, setFilter] = useState<"all" | "correct" | "wrong" | "skipped" | "flagged">("all");
  const counts = {
    all: items.length,
    correct: items.filter((i) => i.outcome === "correct").length,
    wrong: items.filter((i) => i.outcome === "wrong" || i.outcome === "partial").length,
    skipped: items.filter((i) => i.outcome === "skipped").length,
    flagged: items.filter((i) => i.flagged).length,
  };
  const shown = items.filter((i) =>
    filter === "all" ? true : filter === "correct" ? i.outcome === "correct" : filter === "wrong" ? i.outcome === "wrong" || i.outcome === "partial" : filter === "skipped" ? i.outcome === "skipped" : i.flagged,
  );
  const tabs: { id: typeof filter; label: string }[] = [
    { id: "all", label: t.filterAll },
    { id: "correct", label: t.filterCorrect },
    { id: "wrong", label: t.filterWrong },
    { id: "skipped", label: t.filterSkipped },
    { id: "flagged", label: t.filterFlagged },
  ];

  return (
    <section>
      <h2 className="sr-only">{t.review}</h2>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 print:hidden">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            aria-pressed={filter === tab.id}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition",
              filter === tab.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {tab.label}
            <span className={cn("rounded-full px-1.5 text-xs", filter === tab.id ? "bg-white/20" : "bg-muted")}>{formatNumber(counts[tab.id], locale)}</span>
          </button>
        ))}
      </div>

      <ol className="flex flex-col gap-4">
        {shown.map((q) => (
          <li key={q.id} className="flex flex-col gap-3">
            {q.showParent && q.parent && <div className="rounded-3xl border border-accent/40 bg-accent-soft p-5">{q.parent}</div>}
            <article
              className={cn(
                "rounded-3xl border bg-card p-5 shadow-soft sm:p-6",
                q.outcome === "correct" ? "border-success/40" : q.outcome === "wrong" ? "border-danger/40" : q.outcome === "partial" ? "border-warning/40" : "border-border",
              )}
            >
              <header className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="grid h-8 min-w-8 place-items-center rounded-xl bg-muted px-2 font-semibold">{q.no}</span>
                <OutcomeBadge outcome={q.outcome} t={t} />
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Clock className="size-3.5" /> {humanDuration(q.timeMs, locale)}
                </span>
                {q.flagged && (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <Flag className="size-3.5" />
                  </span>
                )}
                {q.othersPct !== null && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground" title={t.othersRightHint}>
                    <Users className="size-3.5" /> {t.othersRight.replace("{p}", formatNumber(q.othersPct, locale))}
                  </span>
                )}
                {q.pastPaper && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success" title={t.pastPaper}>
                    <BadgeCheck className="size-3.5" /> {q.pastPaper}
                  </span>
                )}
                <span className="ml-auto font-semibold tabular-nums">
                  {q.score === null ? "…" : formatNumber(q.score, locale)} / {formatNumber(q.marks, locale)}
                </span>
              </header>
              {q.gap ? (
                <div className="text-[1.02rem]">
                  <GapArea q={q.gap.q} stem={q.stem} value={q.gap.response} bn={qLang(q.lang, locale) === "bn"} t={t.gaps} right={q.gap.right} notes={q.gap.notes ?? null} />
                </div>
              ) : (
                <div className="text-[1.02rem]">{q.stem}</div>
              )}
              {q.order && <OrderReview options={q.order.options} picked={q.order.picked} t={t.gaps} />}

              {q.matching && (
                <ul className="mt-4 flex flex-col gap-2 text-sm">
                  {q.matching.map((m, i) => {
                    const ok = !!m.picked && m.picked === m.right;
                    return (
                      <li key={i} className={cn("rounded-2xl border px-4 py-2.5", ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft")}>
                        {m.left} → <b>{m.picked || "—"}</b>
                        {!ok && <span className="ml-2 text-success">✓ {m.right}</span>}
                      </li>
                    );
                  })}
                </ul>
              )}

              {!q.matching && q.options.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2">
                  {q.options.map((o, i) => (
                    <li
                      key={o.id}
                      className={cn(
                        "flex flex-col gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-sm",
                        o.isCorrect ? "border-success bg-success-soft" : o.picked ? "border-danger bg-danger-soft" : "border-border",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={cn(
                            "grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold",
                            o.isCorrect ? "bg-success text-white" : o.picked ? "bg-danger text-white" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {optionLetter(i, q.lang, locale)}
                        </span>
                        <span className="flex-1"><InlineText text={o.text} /></span>
                        {o.isCorrect && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label={t.correct} />}
                        {o.picked && !o.isCorrect && <XCircle className="size-4 shrink-0 text-danger" aria-label={t.wrong} />}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {q.textAnswer !== null && (
                <div className={cn("mt-4 grid gap-2", !q.model && "sm:grid-cols-2")}>
                  <div className={cn("rounded-2xl p-4 text-sm", q.outcome === "correct" ? "bg-success-soft" : q.outcome === "skipped" || q.outcome === "pending" ? "bg-muted" : "bg-danger-soft")}>
                    <p className="mb-1 text-xs font-semibold text-muted-foreground">{t.yourAnswerWas}</p>
                    <p className="whitespace-pre-wrap">{q.textAnswer || t.unanswered}</p>
                  </div>
                  {q.correctText && (
                    <div className="rounded-2xl bg-success-soft p-4 text-sm">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground">{t.correctAnswer}</p>
                      <p className="whitespace-pre-wrap">{q.correctText}</p>
                    </div>
                  )}
                </div>
              )}
              {q.textAnswer === null && q.options.length === 0 && !q.matching && q.outcome === "skipped" && (
                <p className="mt-4 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{t.unanswered}</p>
              )}
              {q.model && (
                <details className="group mt-3 rounded-2xl bg-success-soft p-4 text-sm" open={q.outcome !== "skipped"}>
                  <summary className="cursor-pointer font-semibold text-success">{t.modelAnswer}</summary>
                  <div className="mt-2">{q.model}</div>
                </details>
              )}
              {q.unpaid && <p className="mt-3 text-sm text-warning">{creditText(locale).waitAnswer}</p>}
              {q.needsReview && <p className="mt-3 text-sm text-warning">{t.pendingReview}</p>}
              {q.feedback && (
                <p className="mt-3 rounded-2xl border border-border p-4 text-sm">
                  <span className="font-semibold">{t.feedback}: </span>
                  {q.feedback}
                </p>
              )}
              {q.explanation && (
                <p className="mt-3 rounded-2xl bg-secondary p-4 text-sm leading-relaxed">
                  <span className="font-semibold text-primary">{t.explanation}: </span>
                  <InlineText text={q.explanation} />
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                {q.ask && (
                  <button type="button" onClick={() => openSathi({ question: q.ask!, draft: true })} className={cn(act, "border-foreground/15 text-foreground hover:bg-muted")}>
                    <Sparkles className="size-3.5" /> {x.ask.button}
                  </button>
                )}
                {q.similar && q.outcome !== "correct" && (
                  <Link href={q.similar} className={cn(act, "border-border text-muted-foreground hover:text-primary")}>
                    <Shuffle className="size-3.5" /> {x.similar}
                  </Link>
                )}
                {q.canRevise && <ReviseQuestion id={q.id} x={x} />}
                <button type="button" onClick={() => openReport({ type: "question", id: q.id })} className={cn(act, "border-border text-muted-foreground hover:text-danger")}>
                  <Flag className="size-3.5" /> {t.reportQuestion}
                </button>
                <SaveQuestion id={q.id} initial={q.saved} t={t} loginHref={loginHref} />
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}

const act = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition disabled:opacity-60";

function ReviseQuestion({ id, x }: { id: string; x: ResultsText }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending || done}
      onClick={() =>
        start(async () => {
          const r = await reviseQuestion(id).catch(() => ({ error: "network" }));
          if ("error" in r && r.error) return void toast(x.revise.failed);
          setDone(true);
        })
      }
      className={cn(act, done ? "border-success/40 bg-success-soft text-success disabled:opacity-100" : "border-border text-muted-foreground hover:text-primary")}
    >
      {done ? <CheckCircle2 className="size-3.5" /> : <Repeat className="size-3.5" />} {done ? x.revise.done : x.revise.button}
    </button>
  );
}

function OutcomeBadge({ outcome, t }: { outcome: Outcome; t: Dict["exams"] }) {
  const map = {
    correct: { icon: CheckCircle2, cls: "bg-success-soft text-success", label: t.correct },
    partial: { icon: MinusCircle, cls: "bg-warning-soft text-warning", label: t.correct + " ½" },
    wrong: { icon: XCircle, cls: "bg-danger-soft text-danger", label: t.wrong },
    skipped: { icon: CircleDashed, cls: "bg-muted text-muted-foreground", label: t.filterSkipped },
    pending: { icon: Hourglass, cls: "bg-accent-soft text-warning", label: "…" },
  }[outcome];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", map.cls)}>
      <map.icon className="size-3.5" /> {map.label}
    </span>
  );
}

function SaveQuestion({ id, initial, t, loginHref }: { id: string; initial: boolean; t: Dict["exams"]; loginHref: string }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setSaved((v) => !v);
          const r = await toggleQuestionBookmark(id);
          if (r.error === "unauthorized") return openLogin(loginHref);
          if (typeof r.saved === "boolean") setSaved(r.saved);
        })
      }
      aria-pressed={saved}
      className={cn(
        act,
        saved ? "border-accent bg-accent-soft text-warning" : "border-border text-muted-foreground hover:text-primary",
      )}
    >
      {saved ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
      {saved ? t.savedQuestion : t.saveQuestion}
    </button>
  );
}
