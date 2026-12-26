"use client";

import { ChevronLeft, ChevronRight, Eye, EyeOff, HelpCircle, Landmark } from "@/components/icons";
import { useState, type ReactNode } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Answer, Question } from "@/lib/ict/questions";
import type { BoardQ } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { M } from "./maths-text";
import { useIctPrefs } from "./prefs";
import { QuestionCard } from "./question";

/** The same idea seen several ways: tabs (the panels are rendered on the server and passed in). */
export function LessonTabs({ titles, panels }: { titles: string[]; panels: ReactNode[] }) {
  const [on, setOn] = useState(0);
  return (
    <div className="not-prose overflow-hidden rounded-3xl bg-card shadow-soft">
      <div role="tablist" className="nd-scroll-thin flex gap-1 overflow-x-auto border-b border-border p-1.5">
        {titles.map((t, i) => (
          <button key={t} type="button" role="tab" aria-selected={on === i} onClick={() => setOn(i)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition", on === i ? "bg-foreground text-background" : "text-foreground/70 hover:bg-muted")}>
            <M>{t}</M>
          </button>
        ))}
      </div>
      {panels.map((p, i) => (
        <div key={i} role="tabpanel" hidden={on !== i} className="p-4 sm:p-5">
          {p}
        </div>
      ))}
    </div>
  );
}

/** Think first, then open the answer. */
export function Reveal({ q, answer, Q }: { q: ReactNode; answer: ReactNode; Q: IctLabels["qs"] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="not-prose rounded-3xl border border-dashed border-foreground/25 bg-card p-4 sm:p-5">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
        <HelpCircle className="size-4" /> {Q.thinkFirst}
      </p>
      <p className="mt-1.5 font-semibold leading-relaxed">{q}</p>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
        {open ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {open ? Q.hide : Q.reveal}
      </button>
      {open && <div className="mt-3 rounded-2xl bg-success-soft/70 p-3.5 text-[15px] leading-relaxed">{answer}</div>}
    </div>
  );
}

/** One practice question inside the text. */
export function InlineQuestion({ q, seed, Q }: { q: Question; seed: string; Q: IctLabels["qs"] }) {
  return (
    <div className="not-prose">
      <QuestionCard q={q} seed={seed} Q={Q} compact />
    </div>
  );
}

/** Several practice questions in a row inside the text: one at a time, previous / next. */
export function InlineDeck({ qs, seed, Q }: { qs: Question[]; seed: string; Q: IctLabels["qs"] }) {
  const [at, setAt] = useState(0);
  const [res, setRes] = useState<(boolean | null)[]>(() => qs.map(() => null));
  const goOn = useAutoNext(qs.length, setAt);
  return (
    <div className="not-prose rounded-3xl bg-card p-3 shadow-soft sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <p className="text-sm font-bold">{Q.thinkFirst}</p>
        <div className="flex w-28 gap-0.5" aria-hidden>
          {res.map((r, i) => (
            <span key={i} className={cn("h-1.5 min-w-0 flex-1 rounded-full", i === at ? "bg-foreground" : r === null ? "bg-muted" : r ? "bg-success" : "bg-danger")} />
          ))}
        </div>
      </div>
      {qs.map((q, i) => (
        <div key={i} hidden={at !== i}>
          <QuestionCard q={q} n={bn(i + 1)} seed={`${seed}:${i}`} Q={Q} compact onResult={(r) => (setRes((x) => x.map((v, j) => (j === i ? r : v))), goOn(r, i))} />
        </div>
      ))}
      <div className="mt-2 flex items-center justify-between">
        <button type="button" onClick={() => setAt((x) => Math.max(0, x - 1))} disabled={at === 0} className="inline-flex h-9 items-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
          <ChevronLeft className="size-4" /> {Q.prev}
        </button>
        <span className="text-xs font-semibold tabular-nums text-muted-foreground">
          {bn(at + 1)}/{bn(qs.length)}
        </span>
        <button type="button" onClick={() => setAt((x) => Math.min(qs.length - 1, x + 1))} disabled={at === qs.length - 1} className="inline-flex h-9 items-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
          {Q.next} <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** With "next question by itself" on, a right answer moves on after a moment (unless the learner already did). */
export function useAutoNext(count: number, setAt: (f: (x: number) => number) => void) {
  const { settings } = useIctPrefs();
  return (right: boolean, i: number) => {
    if (settings.autoNext && right && i < count - 1) window.setTimeout(() => setAt((x) => (x === i ? i + 1 : x)), 1400);
  };
}

/** Real board questions on this lesson, one at a time, each with the paper it came in. Only the open one is in the page. */
export function BoardDeck({ items, seed, Q }: { items: BoardQ[]; seed: string; Q: IctLabels["qs"] }) {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => items.map(() => null));
  const [res, setRes] = useState<(boolean | null)[]>(() => items.map(() => null));
  const goOn = useAutoNext(items.length, setAt);
  const b = items[at];
  const right = res.filter((r) => r).length;
  const done = res.filter((r) => r !== null).length;
  return (
    <section className="not-prose rounded-3xl bg-card p-3 shadow-soft sm:p-4" aria-label={Q.boardTitle}>
      <div className="mb-3 flex items-center gap-3 px-1 pt-1">
        <Landmark className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-bold leading-snug">{Q.boardTitle}</h3>
          <p className="text-[13px] text-muted-foreground">{done ? Q.boardScore.replace("{d}", bn(done)).replace("{r}", bn(right)) : Q.boardN.replace("{n}", bn(items.length))}</p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-muted-foreground">
          {bn(at + 1)}/{bn(items.length)}
        </span>
      </div>
      <div className="mb-2 flex flex-wrap gap-1.5 px-1">
        {b.from.map((f) => (
          <span key={f} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">{f}</span>
        ))}
      </div>
      <QuestionCard
        key={at}
        q={{ q: b.q, options: b.options as [string, string, string, string], a: b.a as 0, why: b.why }}
        n={bn(at + 1)}
        seed={`${seed}:${at}`}
        Q={Q}
        compact
        initial={answers[at]}
        onResult={(r, a) => {
          setAnswers((x) => x.map((v, j) => (j === at ? a : v)));
          setRes((x) => x.map((v, j) => (j === at ? r : v)));
          goOn(r, at);
        }}
      />
      {items.length > 1 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setAt((x) => Math.max(0, x - 1))} disabled={at === 0} className="inline-flex h-11 items-center justify-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
            <ChevronLeft className="size-4" /> {Q.prev}
          </button>
          <button type="button" onClick={() => setAt((x) => Math.min(items.length - 1, x + 1))} disabled={at === items.length - 1} className="inline-flex h-11 items-center justify-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold disabled:opacity-40">
            {Q.next} <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
}

const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
