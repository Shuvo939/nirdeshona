"use client";

import { ArrowRight, BadgeCheck, Check, CheckCircle2, Clock, LogOut, Repeat, RotateCcw, Shuffle, SkipForward, Sparkles, X, XCircle } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { InlineText } from "@/components/content/math";
import { QuestionMd as Md } from "@/components/content/question-md";
import type { AnswerResponse } from "@/lib/db/schema";
import { formatDuration, humanDuration } from "@/lib/exam/format";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { practiceText } from "@/lib/i18n/practice";
import { cn, href } from "@/lib/utils";
import { optionLetter } from "@/lib/exam/labels";

export type PracticeQ = { id: string; type: string; stem: string; marks: number; language?: string; options: { id: string; text: string }[]; pastPaper?: string | null };
type Check = { correct: boolean; score: number; marks: number; correctOptionIds: string[]; expected: string | null; explanation: string | null };
type Result = { response: AnswerResponse | null; check: Check | null; skipped: boolean };

const OPTION_TYPES = new Set(["mcq_single", "mcq_multi", "true_false"]);

const isEmpty = (r: AnswerResponse | null) => !r || ("optionIds" in r ? r.optionIds.length === 0 : "text" in r ? !r.text.trim() : "value" in r ? !r.value.trim() : true);

/**
 * Practice mode: one question at a time, each answer checked by the server right away, a summary at
 * the end. The score lives only in this page's memory; what was missed can be put in revision.
 */
export function PracticeRunner({
  questions: initial,
  locale,
  t,
  q: quiz,
  onExit,
  onNewSet,
  onMissed,
  checkUrl = "/api/exams/practice/check",
  labels,
}: {
  questions: PracticeQ[];
  locale: Locale;
  t: Dict["exams"];
  q: Dict["quiz"];
  onExit: () => void;
  onNewSet: () => void;
  /** Puts the missed questions in revision and says how many (null: it failed). Left out where that happens by itself. */
  onMissed?: (ids: string[]) => Promise<number | null>;
  /** Where each answer is checked (revision uses its own route, which also moves the card). */
  checkUrl?: string;
  /** Overrides for a few labels (revision: "saved", "back", "more due"). */
  labels?: Partial<Dict["quiz"]>;
}) {
  const L = { ...quiz, ...labels };
  const bn = locale === "bn";
  const n = (v: number) => formatNumber(v, locale);
  const [questions, setQuestions] = useState(initial);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [response, setResponse] = useState<AnswerResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [kept, setKept] = useState<"" | "busy" | "done" | "failed">("");
  const M = practiceText(locale).missed;
  const top = useRef<HTMLDivElement>(null);

  const cur = questions[i];
  const res = cur ? results[cur.id] : undefined;

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt), 1000);
    return () => clearInterval(id);
  }, [startedAt, done]);

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const check = useCallback(async () => {
    if (!cur || res || checking || isEmpty(response)) return;
    setChecking(true);
    setError(null);
    const r = await fetch(checkUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: cur.id, response }),
    }).catch(() => null);
    const data = r?.ok ? ((await r.json()) as Check) : null;
    setChecking(false);
    if (!data) {
      setError(t.notOpen);
      return;
    }
    setResults((m) => ({ ...m, [cur.id]: { response, check: data, skipped: false } }));
  }, [cur, res, checking, response, t.notOpen, checkUrl]);

  const next = useCallback(() => {
    if (i + 1 >= questions.length) {
      setDone(true);
      setElapsed(Date.now() - startedAt);
    } else {
      setI(i + 1);
      setResponse(null);
    }
    scrollTop();
  }, [i, questions.length, startedAt]);

  const skip = () => {
    if (!cur) return;
    setResults((m) => ({ ...m, [cur.id]: { response: null, check: null, skipped: true } }));
    next();
  };

  const restart = useCallback((subset: PracticeQ[]) => {
    setQuestions(subset);
    setI(0);
    setResults({});
    setResponse(null);
    setDone(false);
    setKept("");
    setStartedAt(Date.now());
    setElapsed(0);
    scrollTop();
  }, []);

  // Keyboard: digits pick options, Enter checks then moves on.
  useEffect(() => {
    if (done || !cur) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA";
      if (e.key === "Enter" && !e.shiftKey) {
        if (res) next();
        else void check();
        if (!typing || res) e.preventDefault();
        return;
      }
      if (typing || res || !OPTION_TYPES.has(cur.type)) return;
      const k = Number(e.key);
      const o = cur.options[k - 1];
      if (!o) return;
      if (cur.type === "mcq_multi") {
        const ids = response && "optionIds" in response ? response.optionIds : [];
        setResponse({ optionIds: ids.includes(o.id) ? ids.filter((x) => x !== o.id) : [...ids, o.id] });
      } else setResponse({ optionIds: [o.id] });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cur, res, response, done, check, next]);

  if (done) {
    const list = questions.map((qq) => ({ q: qq, r: results[qq.id] }));
    const right = list.filter((x) => x.r?.check?.correct).length;
    const missed = list.filter((x) => !x.r?.check?.correct).map((x) => x.q);
    const pct = questions.length ? Math.round((right / questions.length) * 100) : 0;
    return (
      <div ref={top} className="flex scroll-mt-24 flex-col gap-5">
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-soft sm:p-8">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl tint-violet">
            <Sparkles className="size-6" />
          </span>
          <h2 className="mt-4 font-display text-2xl text-brand-deep">{L.doneTitle}</h2>
          <p className="mt-2 text-4xl font-bold tabular-nums">{n(pct)}%</p>
          <p className="mt-1 text-muted-foreground">
            {L.doneScore.replace("{c}", n(right)).replace("{n}", n(questions.length))} · {L.doneTime.replace("{t}", humanDuration(elapsed, locale))}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">{L.notSaved}</p>
          {onMissed && missed.length > 0 && (
            <div className="mt-4" data-missed-revision>
              {kept === "done" ? (
                <p className="flex flex-wrap items-center justify-center gap-x-2 text-sm font-semibold" role="status">
                  <Check className="size-4 text-success" /> {M.done.replace("{n}", n(missed.length))}
                  <Link href={href(locale, "/dashboard/review")} className="underline underline-offset-4">
                    {M.open}
                  </Link>
                </p>
              ) : (
                <button
                  type="button"
                  disabled={kept === "busy"}
                  onClick={async () => {
                    setKept("busy");
                    setKept((await onMissed(missed.map((x) => x.id))) === null ? "failed" : "done");
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70 disabled:opacity-60"
                >
                  <Repeat className="size-4" /> {M.button} ({n(missed.length)})
                </button>
              )}
              {kept === "failed" && (
                <p role="alert" className="mt-2 text-sm text-danger">
                  {M.failed}
                </p>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {missed.length > 0 && missed.length < questions.length && (
              <button type="button" onClick={() => restart(missed)} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                <RotateCcw className="size-4" /> {L.againWrong} ({n(missed.length)})
              </button>
            )}
            <button type="button" onClick={() => restart(questions)} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
              <RotateCcw className="size-4" /> {L.againAll}
            </button>
            <button type="button" onClick={onNewSet} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
              <Shuffle className="size-4" /> {L.newSet}
            </button>
            <button type="button" onClick={onExit} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-muted-foreground hover:bg-muted">
              {L.backToBuilder}
            </button>
          </div>
        </div>
        <ol className="flex flex-col gap-2">
          {list.map(({ q: qq, r }, k) => (
            <li key={qq.id} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", r?.check?.correct ? "bg-success/15 text-success" : r?.skipped ? "bg-muted text-muted-foreground" : "bg-danger-soft text-danger")}>
                {r?.check?.correct ? <Check className="size-4" /> : r?.skipped ? "–" : <X className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  {n(k + 1)}. {r?.skipped ? L.skipped : r?.check?.correct ? L.correct : L.wrong}
                </p>
                <Md className="mt-1 text-[0.95rem] leading-relaxed">{qq.stem}</Md>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (!cur) return null;
  const chosen = response && "optionIds" in response ? response.optionIds : [];
  const c = res?.check;
  const multi = cur.type === "mcq_multi";
  const answered = Object.keys(results).length;

  return (
    <div ref={top} className="flex scroll-mt-24 flex-col gap-4">
      {/* Progress */}
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">{L.progress.replace("{i}", n(i + 1)).replace("{n}", n(questions.length))}</span>
        <span className="flex items-center gap-3 text-muted-foreground">
          <span className="flex items-center gap-1 tabular-nums">
            <Clock className="size-4" /> {formatDuration(elapsed)}
          </span>
          <button type="button" onClick={onExit} className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-muted hover:text-foreground" title={L.exit}>
            <LogOut className="size-4" /> <span className="hidden sm:inline">{L.exit}</span>
          </button>
        </span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {questions.map((qq, k) => {
          const r = results[qq.id];
          return <span key={qq.id} className={cn("h-1.5 flex-1 rounded-full", r?.check?.correct ? "bg-success" : r?.check ? "bg-danger" : r?.skipped ? "bg-muted-foreground/40" : k === i ? "bg-primary" : "bg-muted")} />;
        })}
      </div>

      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
        {cur.pastPaper && (
          <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
            <BadgeCheck className="size-3.5" /> {cur.pastPaper}
          </span>
        )}
        <Md className="text-[1.05rem]">{cur.stem}</Md>
        {multi && <p className="mt-2 text-xs font-medium text-muted-foreground">{t.types.mcq_multi}</p>}

        <div className="mt-5">
          {OPTION_TYPES.has(cur.type) ? (
            <div className="flex flex-col gap-2.5" role={multi ? "group" : "radiogroup"}>
              {cur.options.map((o, k) => {
                const on = chosen.includes(o.id);
                const isRight = c?.correctOptionIds.includes(o.id);
                const text = cur.type === "true_false" ? (o.text === "true" ? t.true : o.text === "false" ? t.false : o.text) : o.text;
                return (
                  <label
                    key={o.id}
                    data-option
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border-2 px-3 py-3 transition",
                      !res && "cursor-pointer active:scale-[0.99]",
                      c ? (isRight ? "border-success bg-success/10" : on ? "border-danger bg-danger-soft" : "border-border opacity-70") : on ? "border-primary bg-secondary" : "border-border hover:bg-muted/50",
                    )}
                  >
                    <input
                      type={multi ? "checkbox" : "radio"}
                      name={cur.id}
                      checked={on}
                      disabled={!!res}
                      onChange={() => setResponse({ optionIds: multi ? (on ? chosen.filter((x) => x !== o.id) : [...chosen, o.id]) : [o.id] })}
                      className="sr-only"
                    />
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl border text-sm font-bold", on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")} aria-hidden>
                      {optionLetter(k, cur.language, bn ? "bn" : "en")}
                    </span>
                    <span className="min-w-0 flex-1"><InlineText text={text} /></span>
                    {c && isRight && <CheckCircle2 className="size-5 shrink-0 text-success" />}
                    {c && on && !isRight && <XCircle className="size-5 shrink-0 text-danger" />}
                  </label>
                );
              })}
            </div>
          ) : (
            <input
              autoFocus
              inputMode={cur.type === "numeric" ? "decimal" : "text"}
              disabled={!!res}
              value={response && "value" in response ? response.value : response && "text" in response ? response.text : ""}
              onChange={(e) => setResponse(cur.type === "numeric" ? { value: e.target.value } : { text: e.target.value })}
              placeholder={L.yourAnswer}
              aria-label={L.yourAnswer}
              className={cn(
                "w-full max-w-md rounded-2xl border-2 bg-background px-4 py-3 text-lg",
                c ? (c.correct ? "border-success" : "border-danger") : "border-border focus:border-primary",
              )}
            />
          )}
        </div>

        {c && (
          <div data-feedback className={cn("mt-5 rounded-2xl p-4", c.correct ? "bg-success/10" : "bg-danger-soft")} role="status">
            <p className={cn("flex items-center gap-2 font-semibold", c.correct ? "text-success" : "text-danger")}>
              {c.correct ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
              {c.correct ? L.correct : c.score > 0 ? L.partly : L.wrong}
            </p>
            {!c.correct && c.expected && <p className="mt-1.5 text-sm"><InlineText text={L.answerWas.replace("{a}", () => c.expected!)} /></p>}
            {c.explanation && (
              <div className="mt-3 border-t border-foreground/10 pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{L.explanation}</p>
                <Md className="text-[0.95rem]">{c.explanation}</Md>
              </div>
            )}
          </div>
        )}
        {error && <p className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      </div>

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-2 rounded-3xl border border-border bg-card/95 p-3 shadow-float backdrop-blur md:bottom-3">
        {!res ? (
          <button type="button" onClick={skip} className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted">
            <SkipForward className="size-4" /> {L.skip}
          </button>
        ) : (
          <span className="px-2 text-xs text-muted-foreground">
            {n(answered)} / {n(questions.length)}
          </span>
        )}
        {!res ? (
          <button type="button" onClick={() => void check()} disabled={checking || isEmpty(response)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50 sm:flex-none">
            <Check className="size-4" /> {L.check}
          </button>
        ) : (
          <button type="button" onClick={next} autoFocus className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground sm:flex-none">
            {i + 1 >= questions.length ? L.finish : L.next} <ArrowRight className="size-4" />
          </button>
        )}
      </div>
      <p className="hidden text-center text-xs text-muted-foreground sm:block">
        {L.keys} · {L.notSaved}
      </p>
    </div>
  );
}
