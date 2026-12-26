"use client";

import { BadgeCheck, ChevronLeft, ChevronRight, Eye, EyeOff } from "@/components/icons";
import { useState } from "react";

import { boardLabel } from "@/lib/exam/boards";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Cq, ShortQ } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { IctMarkdown, M } from "./maths";

/** A chapter's creative questions, one at a time, each part with its model answer behind a tap. */
export function CqDeck({ items, L, locale }: { items: Cq[]; L: IctLabels; locale: Locale }) {
  const B = L.bank;
  const [i, setI] = useState(0);
  const [open, setOpen] = useState<boolean[]>([false, false, false, false]);
  const q = items[i];
  const go = (k: number) => {
    setI(k);
    setOpen([false, false, false, false]);
  };
  const all = open.every(Boolean);
  const n = (x: number) => formatNumber(x, locale);
  return (
    <section className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <h2 className="text-lg font-bold">{B.cqTitle}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{B.cqText}</p>

      {/* Which question: numbered dots that scroll on phones. */}
      <div className="nd-scroll-thin -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {items.map((_, k) => (
          <button key={k} type="button" onClick={() => go(k)} aria-current={k === i} className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums transition", k === i ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
            {n(k + 1)}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-2xl bg-muted/50 p-4">
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {B.stem} {n(i + 1)}
          {q.board && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 font-semibold normal-case tracking-normal text-success">
              <BadgeCheck className="size-3.5" /> {boardLabel(q.board.name, locale)} {String(q.board.year).replace(/\d/g, (d) => n(Number(d)))}
            </span>
          )}
        </p>
        <IctMarkdown className="prose-nd mt-1 max-w-none text-[15px] leading-relaxed [&>*+p]:mt-2.5! [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_:is(td,th)]:min-w-0! [&_:is(td,th)]:px-2.5!">{q.stem}</IctMarkdown>
      </div>

      <ol className="mt-3 flex flex-col gap-2">
        {q.parts.map((p, k) => (
          <li key={k} className="overflow-hidden rounded-2xl border border-border">
            <div className="p-3.5">
              <p className="text-[15px] leading-relaxed">
                <span className="font-bold">{L.cqParts[k]}</span> — <M>{p}</M>
              </p>
              {q.answers ? (
                <button type="button" onClick={() => setOpen((o) => o.map((v, j) => (j === k ? !v : v)))} aria-expanded={open[k]} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-semibold">
                  {open[k] ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {open[k] ? B.hide : B.show}
                </button>
              ) : (
                k === 3 && <p className="mt-2 text-xs text-muted-foreground">{B.noAnswer}</p>
              )}
            </div>
            {q.answers && open[k] && (
              <div className="prose-sm border-t border-border bg-success-soft/60 px-3.5 py-3 text-[15px] leading-relaxed">
                <IctMarkdown className="prose-nd max-w-none text-[15px] [&>*+p]:mt-2.5! [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_:is(td,th)]:min-w-0! [&_:is(td,th)]:px-2.5!">{q.answers[k]}</IctMarkdown>
              </div>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => go(Math.max(0, i - 1))} disabled={i === 0} className="inline-flex h-10 items-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
          <ChevronLeft className="size-4" /> {B.prev}
        </button>
        {q.answers && (
          <button type="button" onClick={() => setOpen([!all, !all, !all, !all])} className="mx-auto inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-foreground">
            {all ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {all ? B.hideAll : B.showAll}
          </button>
        )}
        <button type="button" onClick={() => go(Math.min(items.length - 1, i + 1))} disabled={i === items.length - 1} className="ml-auto inline-flex h-10 items-center gap-1 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background disabled:opacity-40">
          {B.next} <ChevronRight className="size-4" />
        </button>
      </div>
    </section>
  );
}

/** Short questions (জ্ঞানমূলক / অনুধাবনমূলক) with answers behind a tap, filterable by level. */
export function ShortQa({ items, L, locale }: { items: ShortQ[]; L: IctLabels; locale: Locale }) {
  const B = L.bank;
  const [level, setLevel] = useState<0 | 1 | 2>(0);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const shown = items.map((x, k) => ({ ...x, k })).filter((x) => !level || x.level === level);
  const count = (l: 0 | 1 | 2) => formatNumber(items.filter((x) => !l || x.level === l).length, locale);
  return (
    <section className="not-prose rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <h2 className="text-lg font-bold">{B.shortTitle}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{B.shortText}</p>
      <div role="tablist" className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
        {([0, 1, 2] as const).map((l) => (
          <button key={l} type="button" role="tab" aria-selected={level === l} onClick={() => setLevel(l)} className={cn("h-9 truncate rounded-xl px-2 text-[13px] font-semibold transition", level === l ? "bg-card text-foreground shadow-soft" : "text-muted-foreground")}>
            {l === 0 ? `${B.all} · ${count(0)}` : l === 1 ? B.level1 : B.level2}
          </button>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {shown.map((x) => {
          const on = open.has(x.k);
          return (
            <li key={x.k} className="overflow-hidden rounded-2xl border border-border">
              <button
                type="button"
                aria-expanded={on}
                onClick={() =>
                  setOpen((s) => {
                    const t = new Set(s);
                    if (t.has(x.k)) t.delete(x.k);
                    else t.add(x.k);
                    return t;
                  })
                }
                className="flex w-full items-start gap-3 p-3.5 text-left"
              >
                <span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", x.level === 1 ? "bg-muted" : "bg-foreground text-background")}>{B.marks[x.level]}</span>
                <span className="min-w-0 flex-1 text-[15px] font-semibold leading-relaxed"><M>{x.q}</M></span>
                {on ? <EyeOff className="mt-1 size-4 shrink-0 text-muted-foreground" /> : <Eye className="mt-1 size-4 shrink-0 text-muted-foreground" />}
              </button>
              {on && <p className="border-t border-border bg-success-soft/60 px-3.5 py-3 text-[15px] leading-relaxed"><M>{x.a}</M></p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
