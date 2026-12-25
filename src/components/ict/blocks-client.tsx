"use client";

import { Eye, EyeOff, HelpCircle } from "lucide-react";
import { useState, type ReactNode } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Question } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { QuestionCard } from "./question";

/** The same idea seen several ways: tabs (the panels are rendered on the server and passed in). */
export function LessonTabs({ titles, panels }: { titles: string[]; panels: ReactNode[] }) {
  const [on, setOn] = useState(0);
  return (
    <div className="not-prose overflow-hidden rounded-3xl bg-card shadow-soft">
      <div role="tablist" className="nd-scroll-thin flex gap-1 overflow-x-auto border-b border-border p-1.5">
        {titles.map((t, i) => (
          <button key={t} type="button" role="tab" aria-selected={on === i} onClick={() => setOn(i)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition", on === i ? "bg-foreground text-background" : "text-foreground/70 hover:bg-muted")}>
            {t}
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
export function Reveal({ q, answer, Q }: { q: string; answer: ReactNode; Q: IctLabels["qs"] }) {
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
