"use client";

import { CheckCircle2, CircleAlert, Eye, EyeOff, Lightbulb, Loader2, RotateCcw, Sparkles, XCircle } from "@/components/icons";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { check, percent } from "@/lib/exercises/check";
import type { DataOf, ExercisePayload, Kind, ResponseOf, Result } from "@/lib/exercises/model";
import { toView } from "@/lib/exercises/view";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BLOCKS, SELF_DRIVEN } from "./registry";
import type { ExerciseLabels } from "./types";

const SINGLE: ReadonlySet<Kind> = new Set<Kind>(["choice", "true_false", "short_answer", "numeric"]);
const store = {
  get(key: string): number {
    try {
      return Number(localStorage.getItem(key) ?? 0) || 0;
    } catch {
      return 0;
    }
  },
  set(key: string, v: number) {
    try {
      localStorage.setItem(key, String(v));
    } catch {}
  },
};

/**
 * Runs one embedded exercise: holds the answer, checks it (in the browser for practice,
 * on the server for assessed blocks), shows score, solution and explanation, saves results.
 */
export default function ExerciseRunner({ payload, labels, locale, preview }: { payload: ExercisePayload; labels: ExerciseLabels; locale: "bn" | "en"; preview?: boolean }) {
  const { kind, settings: s, id } = payload;
  const data = payload.data as DataOf[Kind] | undefined;
  const practice = !!data;
  const { user, status } = useAccount();
  const feedback = practice ? s.feedback : s.feedback === "instant" ? "instant" : "check";
  const scored = feedback === "check" || feedback === "instant";

  const [round, setRound] = useState(0);
  const view = useMemo(
    () => (data ? toView(kind, data as never, { shuffle: s.shuffle, seed: `${id}:${round}` }) : payload.view!),
    [data, kind, s.shuffle, id, round, payload.view],
  );
  const openResult = useMemo(() => (practice && feedback === "open" ? check(kind, data as never, null, s) : null), [practice, feedback, kind, data, s]);

  const [response, setResponse] = useState<unknown>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [showSol, setShowSol] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(practice ? payload.explanation : null);
  const [used, setUsed] = useState(0);
  const [best, setBest] = useState(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Browser-only memory of earlier tries (guests included).
    queueMicrotask(() => {
      setUsed(store.get(`nd.exa:${id}`));
      setBest(store.get(`nd.ex:${id}`));
    });
  }, [id]);

  const outOfTries = s.attempts > 0 && used >= s.attempts;
  const shown = openResult ?? result;

  const record = useCallback(
    (r: Result) => {
      if (preview) return;
      const n = used + 1;
      setUsed(n);
      store.set(`nd.exa:${id}`, n);
      const pct = percent(r);
      if (pct > best) {
        setBest(pct);
        store.set(`nd.ex:${id}`, pct);
      }
    },
    [best, id, used, preview],
  );

  const finish = useCallback(
    async (resp: unknown) => {
      if (busy || result || outOfTries) return;
      setError(null);
      if (data) {
        const r = check(kind, data as never, resp as ResponseOf[Kind], s);
        setResult(r);
        record(r);
        if (user && scored && !preview) {
          fetch(`/api/exercises/${id}/attempt`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ result: { score: r.score, max: r.max, marks: r.marks } }),
          })
            .then((res) => res.ok && setSaved(true))
            .catch(() => {});
        }
        return;
      }
      setBusy(true);
      try {
        const res = await fetch(`/api/exercises/${id}/attempt`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ response: resp }),
        });
        if (res.status === 429) {
          setError(labels.limit);
          setUsed(Math.max(used, s.attempts));
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { result: Result; explanation: string | null; saved: boolean };
        setResult(body.result);
        setExplanation(body.explanation);
        setSaved(body.saved);
        record(body.result);
      } catch {
        setError(labels.error);
      } finally {
        setBusy(false);
      }
    },
    [busy, result, outOfTries, data, kind, s, record, user, scored, id, labels, used],
  );

  const onChange = useCallback(
    (r: unknown) => {
      setResponse(r);
      const instant = feedback === "instant" && (kind === "true_false" || (kind === "choice" && !(view as unknown as { multiple: boolean }).multiple));
      if (instant) void finish(r);
    },
    [feedback, kind, view, finish],
  );

  const reveal = () => {
    if (!data) return;
    setResult(check(kind, data as never, response as never, s));
    setShowSol(true);
  };
  const retry = () => {
    setResponse(null);
    setResult(null);
    setShowSol(false);
    setSaved(false);
    setError(null);
    if (practice) setRound((n) => n + 1);
  };

  const Block = BLOCKS[kind];
  const selfDriven = SELF_DRIVEN.has(kind);
  const pct = shown ? percent(shown) : 0;
  const hasSolution = (r: Result) => r.solution !== undefined || !!r.items?.some((x) => x.solution !== undefined && !x.correct);
  const canSolve = s.showSolution && !!shown && !shown.correct && hasSolution(shown) && !["flashcards", "memory", "summary", "write_compare"].includes(kind);

  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={<div className="h-28 animate-pulse rounded-2xl bg-muted" />}>
        <Block
          key={round}
          id={id}
          view={view}
          data={data}
          response={response}
          onChange={onChange}
          onComplete={finish}
          result={shown}
          showSolution={!!openResult || showSol}
          locked={!!shown || busy || outOfTries}
          labels={labels}
          locale={locale}
          settings={s}
        />
      </Suspense>

      {/* Verdict */}
      {result && scored && (
        <Verdict kind={kind} r={result} pct={pct} pass={s.passPercent} labels={labels} locale={locale} />
      )}

      {error && (
        <p className="flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          <CircleAlert className="size-4 shrink-0" /> {error}
        </p>
      )}

      {shown && explanation && (
        <div className="flex gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-[0.97rem] leading-relaxed">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-accent" />
          <div>
            <p className="mb-0.5 text-sm font-semibold text-warning">{labels.explanation}</p>
            <p className="whitespace-pre-line">{explanation}</p>
          </div>
        </div>
      )}

      {/* Actions */}
      {!openResult && (
        <div className="flex flex-wrap items-center gap-2">
          {!result && feedback === "reveal" && practice && (
            <button type="button" onClick={reveal} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground hover:bg-brand-deep">
              <Eye className="size-4" /> {labels.showAnswer}
            </button>
          )}
          {!result && scored && !selfDriven && (
            <button
              type="button"
              disabled={response == null || busy || outOfTries}
              onClick={() => finish(response)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-soft hover:shadow-hover transition hover:bg-brand-deep disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
              {busy ? labels.checking : kind === "write_compare" ? labels.compare : labels.check}
            </button>
          )}
          {result && s.retry && !outOfTries && (
            <button type="button" onClick={retry} className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-semibold">
              <RotateCcw className="size-4" /> {labels.retry}
            </button>
          )}
          {result && scored && canSolve && (
            <button type="button" onClick={() => setShowSol((v) => !v)} className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-semibold">
              {showSol ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {showSol ? labels.hideSolution : labels.showSolution}
            </button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">
            {s.attempts > 0 && scored && (outOfTries ? labels.limit : labels.attemptsLeft.replace("{n}", formatNumber(Math.max(0, s.attempts - used), locale)))}
            {result && scored && (saved ? ` ${labels.saved}` : status === "ready" && !user ? ` ${labels.loginToSave}` : "")}
          </span>
        </div>
      )}
    </div>
  );
}

function Verdict({ kind, r, pct, pass, labels, locale }: { kind: Kind; r: Result; pct: number; pass: number; labels: ExerciseLabels; locale: "bn" | "en" }) {
  const n = (x: number) => formatNumber(Math.round(x * 100) / 100, locale);
  if (kind === "write_compare")
    return (
      <p className="rounded-2xl bg-secondary px-4 py-3 text-sm font-semibold text-primary">
        {labels.keywords}: {n(r.score)}/{n(r.max)}
      </p>
    );
  const single = SINGLE.has(kind);
  const good = single ? r.correct : pct >= pass;
  const tone = r.correct || good ? "success" : r.score > 0 ? "warning" : "danger";
  const Icon = tone === "success" ? (r.correct ? Sparkles : CheckCircle2) : tone === "warning" ? CircleAlert : XCircle;
  const text = r.correct ? labels.correct : single ? (r.score > 0 ? labels.partly : labels.wrong) : good ? labels.passed : labels.notPassed;
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-2 rounded-2xl px-4 py-3",
        tone === "success" ? "bg-success-soft text-success" : tone === "warning" ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger",
      )}
    >
      <p className="flex items-center gap-2 font-semibold">
        <Icon className="size-5 shrink-0" /> <span className="min-w-0 flex-1">{text}</span>
        {!single && (
          <span className="shrink-0 whitespace-nowrap tabular-nums">
            {n(r.score)}/{n(r.max)} · {formatNumber(pct, locale)}%
          </span>
        )}
      </p>
      {!single && (
        <span className="h-2 overflow-hidden rounded-full bg-background/70">
          <span className={cn("block h-full rounded-full", tone === "success" ? "bg-success" : tone === "warning" ? "bg-warning" : "bg-danger")} style={{ width: `${pct}%` }} />
        </span>
      )}
    </div>
  );
}
