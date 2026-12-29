"use client";

import { ChevronLeft, ChevronRight, Eye, EyeOff, HelpCircle } from "@/components/icons";
import { useState, type ReactNode } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Question } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { M } from "./maths-text";
import { useCoursePrefs } from "./prefs";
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
  const { settings } = useCoursePrefs();
  return (right: boolean, i: number) => {
    if (settings.autoNext && right && i < count - 1) window.setTimeout(() => setAt((x) => (x === i ? i + 1 : x)), 1400);
  };
}

const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
