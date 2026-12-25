"use client";

import { Puzzle, Trophy } from "@/components/icons";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

import type { ExercisePayload } from "@/lib/exercises/model";
import { formatNumber } from "@/lib/i18n/config";

import type { ExerciseLabels } from "./types";

const Runner = lazy(() => import("./runner"));

/**
 * An exercise inside an article or lesson. The frame is part of the cached page; the
 * interactive part loads when it scrolls near the screen, so a long article with many
 * blocks stays light. The reader never leaves the page.
 */
export function ExerciseEmbed({ payload, kindLabel, labels, locale }: { payload: ExercisePayload; kindLabel: string; labels: ExerciseLabels; locale: "bn" | "en" }) {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      queueMicrotask(() => setNear(true));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(`nd.ex:${payload.id}`) ?? 0);
      if (v) queueMicrotask(() => setBest(v));
    } catch {}
  }, [payload.id]);

  return (
    <section ref={ref} className="nd-ex not-prose overflow-hidden rounded-3xl border border-border bg-card shadow-soft" aria-label={`${labels.badge}: ${payload.title}`} data-exercise={payload.slug}>
      <header className="flex items-start gap-3 border-b border-border bg-secondary/40 px-4 py-3.5 sm:px-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
          <Puzzle className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
            {labels.badge} · {kindLabel}
          </span>
          <span className="mt-0.5 block font-semibold leading-snug text-brand-deep">{payload.title}</span>
        </span>
        {best > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-warning" title={labels.best}>
            <Trophy className="size-3.5" /> {formatNumber(best, locale)}%
          </span>
        )}
      </header>
      <div className="p-4 sm:p-5">
        {near ? (
          <Suspense fallback={<Skeleton label={labels.loading} />}>
            <Runner payload={payload} labels={labels} locale={locale} />
          </Suspense>
        ) : (
          <Skeleton label={labels.loading} />
        )}
      </div>
    </section>
  );
}

function Skeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label={label}>
      <div className="h-5 w-3/4 animate-pulse rounded-full bg-muted" />
      <div className="h-12 animate-pulse rounded-2xl bg-muted" />
      <div className="h-12 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
