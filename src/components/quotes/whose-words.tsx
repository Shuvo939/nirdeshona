"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ArrowRight, CheckCircle2, Quote, RotateCcw, XCircle } from "@/components/icons";
import { EmptyArt } from "@/components/illustrations/art";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { makeQuiz, type PoolQuote, type QuizQuestion } from "@/lib/quotes/quiz";
import { wordsClass } from "@/lib/quotes/look";
import { cn } from "@/lib/utils";

import { quoteHref, quotesHref, type QuoteLabels } from "./quote-item";

const box = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8";

/** The game: a quote, four names, the source after each answer, and the result at the end. */
export function WhoseWords({ locale, labels: L }: { locale: Locale; labels: QuoteLabels }) {
  const Q = L.quiz;
  const [pool, setPool] = useState<PoolQuote[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<string[]>([]);
  const next = useRef<HTMLButtonElement>(null);
  const n = (x: number) => formatNumber(x, locale);

  const load = useCallback(() => {
    fetch(`/api/quotes/quiz?locale=${locale}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const { items } = (await r.json()) as { items: PoolQuote[] };
        setQuiz(makeQuiz(items));
        setPool(items);
      })
      .catch(() => setFailed(true));
  }, [locale]);
  useEffect(load, [load]);

  const again = () => {
    setQuiz(makeQuiz(pool ?? []));
    setAt(0);
    setPicks([]);
  };

  if (failed)
    return (
      <div className={cn(box, "text-center")}>
        <p>{L.error}</p>
        <button type="button" onClick={() => (setFailed(false), load())} className="mt-3 inline-flex h-11 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground">{L.retry}</button>
      </div>
    );
  // The same height as a question, so nothing jumps when it arrives.
  if (!pool)
    return (
      <div className={box} aria-busy>
        <div className="animate-pulse bg-muted h-5 w-24 rounded-full" />
        <div className="animate-pulse bg-muted mt-6 h-28 rounded-2xl" />
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-muted h-14 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  if (!quiz.length) return <EmptyArt title={Q.soon} text={Q.soonText} />;

  const right = picks.filter((p, i) => p === quiz[i].quote.author).length;
  if (at >= quiz.length)
    return (
      <div className="flex flex-col gap-2 sm:gap-4" data-quiz-done>
        <div className={cn(box, "text-center")}>
          <p className="text-sm font-semibold text-muted-foreground">{Q.done}</p>
          <p className="mt-2 text-4xl font-bold tabular-nums">{Q.score.replace("{n}", n(right)).replace("{of}", n(quiz.length))}</p>
          <p className="mt-2 text-muted-foreground">{right === quiz.length ? Q.all : right * 2 >= quiz.length ? Q.good : Q.low}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={again} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground">
              <RotateCcw className="size-5" /> {Q.again}
            </button>
            <Link href={quotesHref(locale)} className="inline-flex h-12 items-center rounded-full border border-border px-6 font-semibold transition hover:bg-foreground/[0.04]">{L.browse}</Link>
          </div>
        </div>
        <ul className={cn(box, "divide-y divide-border py-2 sm:py-4")}>
          {quiz.map(({ quote }, i) => (
            <li key={quote.id}>
              <Link href={quoteHref(locale, quote)} className="group flex items-start gap-3 py-3">
                {picks[i] === quote.author ? <CheckCircle2 className="mt-1 size-5 shrink-0 text-success" aria-label={Q.right} /> : <XCircle className="mt-1 size-5 shrink-0 text-danger" aria-label={Q.wrong} />}
                <span className="min-w-0">
                  <span lang={quote.locale} className="line-clamp-2 leading-relaxed group-hover:underline">{quote.text}</span>
                  <span className="text-sm text-muted-foreground">{quote.author}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );

  const { quote, choices } = quiz[at];
  const picked = picks[at];
  return (
    <div className={box} data-quiz>
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/[0.07]">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((at + (picked ? 1 : 0)) / quiz.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-muted-foreground">{Q.of.replace("{n}", n(at + 1)).replace("{of}", n(quiz.length))}</span>
      </div>
      <Quote className="mt-6 size-9 text-accent/80" aria-hidden />
      <p lang={quote.locale} className={cn("mt-3 min-h-20 sm:min-h-28", wordsClass(quote.text, "card"))}>{quote.text}</p>
      <div role="group" aria-label={Q.title} className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {choices.map((c) => {
          const is = c === quote.author;
          return (
            <button
              key={c}
              type="button"
              // Not `disabled`: the keyboard stays where it was after answering.
              aria-disabled={!!picked}
              onClick={() => {
                if (picked) return;
                setPicks([...picks, c]);
                requestAnimationFrame(() => next.current?.focus());
              }}
              data-right={picked ? is : undefined}
              className={cn(
                "flex min-h-14 items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left font-semibold transition",
                !picked && "border-border hover:border-foreground/30 hover:bg-foreground/[0.03]",
                picked && (is ? "border-success bg-success-soft text-success" : c === picked ? "border-danger bg-danger/10 text-danger" : "border-border opacity-50"),
              )}
            >
              {c}
              {picked && is && <CheckCircle2 className="size-5 shrink-0" />}
              {picked && !is && c === picked && <XCircle className="size-5 shrink-0" />}
            </button>
          );
        })}
      </div>
      {/* Room is kept for the answer, so the buttons stay where they are. */}
      <div className="mt-5 flex min-h-14 flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="min-w-0 flex-1 text-sm">
          {picked && (
            <>
              <strong className={picked === quote.author ? "text-success" : "text-danger"}>{picked === quote.author ? Q.right : Q.wrong}</strong>
              {quote.source && <span className="block text-muted-foreground">{quote.source}</span>}
            </>
          )}
        </p>
        <button ref={next} type="button" onClick={() => setAt(at + 1)} className={cn("inline-flex h-12 scroll-mb-28 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground", !picked && "invisible")}>
          {at + 1 === quiz.length ? Q.finish : Q.next} <ArrowRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
