"use client";

import { ArrowLeft, ArrowRight, Check, Flag, X } from "lucide-react";
import { Suspense, useState } from "react";

import { check } from "@/lib/exercises/check";
import type { Result, SetData } from "@/lib/exercises/model";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BLOCKS } from "../registry";
import type { BlockProps } from "../types";

function Verdict({
  r,
  labels,
}: {
  r: Result;
  labels: BlockProps<"set">["labels"];
}) {
  const tone = r.correct
    ? "bg-success-soft text-success"
    : r.score > 0
      ? "bg-warning-soft text-warning"
      : "bg-danger-soft text-danger";
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
        tone,
      )}
    >
      {r.correct ? <Check className="size-4" /> : <X className="size-4" />}
      {r.correct ? labels.correct : r.score > 0 ? labels.partly : labels.wrong}
    </p>
  );
}

/** A question set: one question at a time with progress; a total score at the end. */
export function SetBlock(p: BlockProps<"set">) {
  const {
    view,
    response,
    onChange,
    onComplete,
    result,
    showSolution,
    labels,
    locale,
    settings,
    data,
  } = p;
  const items = view.items;
  const answers = response?.answers ?? items.map(() => null);
  const [i, setI] = useState(0);
  const [checked, setChecked] = useState<(Result | null)[]>(() =>
    items.map(() => null),
  );
  const full = data as SetData | undefined;
  const perQuestion =
    !!full && !settings.checkAtEnd && settings.feedback !== "reveal";

  const setAnswer = (k: number, a: unknown) =>
    onChange({ answers: answers.map((x, j) => (j === k ? a : x)) });

  // Finished: show every question with its own result.
  if (result?.items) {
    return (
      <ol className="flex flex-col gap-4">
        {items.map((it, k) => {
          const Block = BLOCKS[it.kind];
          const r = result.items![k];
          return (
            <li
              key={k}
              className="rounded-2xl border border-border bg-background p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-muted-foreground">
                  {labels.question} {formatNumber(k + 1, locale)}
                </span>
                {answers[k] == null ? (
                  <span className="text-sm text-muted-foreground">
                    {labels.unanswered}
                  </span>
                ) : (
                  <Verdict r={r} labels={labels} />
                )}
              </div>
              <Suspense
                fallback={
                  <div className="h-24 animate-pulse rounded-2xl bg-muted" />
                }
              >
                <Block
                  {...p}
                  view={it.view}
                  data={full?.items[k]?.data}
                  response={answers[k] as never}
                  onChange={() => {}}
                  onComplete={() => {}}
                  result={r}
                  showSolution={showSolution}
                  locked
                />
              </Suspense>
            </li>
          );
        })}
      </ol>
    );
  }

  const it = items[i];
  const Block = BLOCKS[it.kind];
  const mine = checked[i];
  const last = i === items.length - 1;
  const answeredCount = answers.filter((a) => a != null).length;

  const checkThis = () => {
    const child = full!.items[i];
    const r = check(
      child.kind,
      child.data as never,
      answers[i] as never,
      settings,
    );
    setChecked((c) => c.map((x, j) => (j === i ? r : x)));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="shrink-0 text-sm font-semibold text-muted-foreground">
          {labels.question} {formatNumber(i + 1, locale)}/
          {formatNumber(items.length, locale)}
        </span>
        <span className="flex flex-1 gap-1" aria-hidden>
          {items.map((_, k) => (
            <span
              key={k}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                checked[k]
                  ? checked[k]!.correct
                    ? "bg-success"
                    : "bg-danger"
                  : k === i
                    ? "bg-primary"
                    : answers[k] != null
                      ? "bg-primary/40"
                      : "bg-muted",
              )}
            />
          ))}
        </span>
      </div>

      <Suspense
        fallback={<div className="h-32 animate-pulse rounded-2xl bg-muted" />}
      >
        <Block
          key={i}
          {...p}
          view={it.view}
          data={full?.items[i]?.data}
          response={answers[i] as never}
          onChange={(a: unknown) => setAnswer(i, a)}
          onComplete={(a: unknown) => setAnswer(i, a)}
          result={mine}
          showSolution={!!mine && settings.showSolution}
          locked={!!mine}
        />
      </Suspense>

      {mine && <Verdict r={mine} labels={labels} />}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <button
          type="button"
          disabled={i === 0}
          onClick={() => setI(i - 1)}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary disabled:opacity-40"
        >
          <ArrowLeft className="size-4" />{" "}
          <span className="max-[379px]:sr-only">{labels.prev}</span>
        </button>
        <span className="flex flex-wrap items-center gap-2">
          {perQuestion && !mine && (
            <button
              type="button"
              disabled={answers[i] == null}
              onClick={checkThis}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-primary disabled:opacity-50"
            >
              <Check className="size-4" /> {labels.check}
            </button>
          )}
          {last ? (
            <button
              type="button"
              disabled={answeredCount === 0}
              onClick={() => onComplete({ answers })}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep disabled:opacity-50"
            >
              <Flag className="size-4" /> {labels.finish}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setI(i + 1)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep"
            >
              {labels.next} <ArrowRight className="size-4" />
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
