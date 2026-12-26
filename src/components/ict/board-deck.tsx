"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { ChevronLeft, ChevronRight, Landmark } from "@/components/icons";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Answer } from "@/lib/ict/questions";
import type { BoardQ } from "@/lib/ict/types";
import { mathMd } from "@/lib/ict/tex";

import { useAutoNext } from "./blocks-client";
import { QuestionCard } from "./question";

const Rich = dynamic(() => import("@/components/content/markdown").then((m) => m.Markdown), { ssr: false });
/** Pictures, tables, code and lists of statements need the full Markdown; most questions are one plain line. */
const RICH = /!\[|\n|```|\|/;
const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

/** Real board questions on this lesson, one at a time, each with the papers it came in. They are a static file, fetched when the deck comes near the screen. */
export function BoardDeck({ lesson, count, Q }: { lesson: string; count: number; Q: IctLabels["qs"] }) {
  const box = useRef<HTMLElement>(null);
  const [items, setItems] = useState<BoardQ[] | null>(null);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<number, { a: Answer; right: boolean }>>({});
  const goOn = useAutoNext(count, setAt);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        void fetch(`/vendor/ict-board/${lesson.replace("/", "-")}.json`)
          .then((r) => (r.ok ? (r.json() as Promise<BoardQ[]>) : null))
          .then((v) => v && setItems(v))
          .catch(() => null);
      },
      { rootMargin: "900px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lesson]);
  const b = items?.[at];
  const done = Object.values(answers);
  return (
    <section ref={box} className="not-prose rounded-3xl bg-card p-3 shadow-soft sm:p-4" aria-label={Q.boardTitle}>
      <div className="mb-3 flex items-center gap-3 px-1 pt-1">
        <Landmark className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-bold leading-snug">{Q.boardTitle}</h3>
          <p className="text-[13px] text-muted-foreground">{done.length ? Q.boardScore.replace("{d}", bn(done.length)).replace("{r}", bn(done.filter((x) => x.right).length)) : Q.boardN.replace("{n}", bn(count))}</p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-muted-foreground">
          {bn(at + 1)}/{bn(count)}
        </span>
      </div>
      {!b ? (
        <div className="h-80 animate-pulse rounded-2xl bg-muted/60" aria-hidden />
      ) : (
        <>
          <div className="mb-2 flex flex-wrap gap-1.5 px-1">
            {b.from.map((f) => (
              <span key={f} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">{f}</span>
            ))}
          </div>
          <QuestionCard
            key={at}
            q={{ q: b.q, options: b.options as [string, string, string, string], a: b.a as 0, why: b.why }}
            body={RICH.test(b.q) ? <Rich math className="prose-nd max-w-none text-[15px] font-semibold [&>*:first-child]:mt-0 [&_img]:max-h-56">{mathMd(b.q)}</Rich> : undefined}
            seed={`${lesson}:board:${at}`}
            Q={Q}
            compact
            initial={answers[at]?.a}
            onResult={(right, a) => {
              setAnswers((x) => ({ ...x, [at]: { a, right } }));
              goOn(right, at);
            }}
          />
        </>
      )}
      {count > 1 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setAt((x) => Math.max(0, x - 1))} disabled={!b || at === 0} className="inline-flex h-11 items-center justify-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
            <ChevronLeft className="size-4" /> {Q.prev}
          </button>
          <button type="button" onClick={() => setAt((x) => Math.min(count - 1, x + 1))} disabled={!b || at === count - 1} className="inline-flex h-11 items-center justify-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
            {Q.next} <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
}
