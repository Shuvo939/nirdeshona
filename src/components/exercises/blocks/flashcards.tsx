"use client";

import { RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";

import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";

/** Flip cards; the reader marks each one "knew it / didn't". */
export function FlashcardsBlock({ view, onComplete, labels, locale }: BlockProps<"flashcards">) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const total = view.cards.length;
  const done = i >= total;

  const answer = (k: boolean) => {
    const nextKnown = known + (k ? 1 : 0);
    setKnown(nextKnown);
    setFlipped(false);
    setI(i + 1);
    if (i + 1 >= total) onComplete({ known: nextKnown });
  };

  if (done)
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <p className="font-display text-3xl text-brand-deep">
          {formatNumber(known, locale)}/{formatNumber(total, locale)}
        </p>
        <button
          type="button"
          onClick={() => {
            setI(0);
            setKnown(0);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary"
        >
          <RotateCcw className="size-4" /> {labels.restart}
        </button>
      </div>
    );

  const card = view.cards[i];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {labels.card} {formatNumber(i + 1, locale)}/{formatNumber(total, locale)}
        </span>
        <span className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${(i / total) * 100}%` }} />
        </span>
      </div>
      <button type="button" onClick={() => setFlipped((f) => !f)} aria-label={labels.flip} className="group h-48 [perspective:1000px] sm:h-56">
        <span className={cn("relative block size-full rounded-3xl transition-transform duration-500 [transform-style:preserve-3d]", flipped && "[transform:rotateY(180deg)]")}>
          <span className="absolute inset-0 grid place-items-center rounded-3xl border-2 border-border bg-secondary/60 p-5 text-center text-xl font-semibold [backface-visibility:hidden]">
            {card.front}
            <span className="absolute bottom-3 text-xs font-normal text-muted-foreground">{labels.flip}</span>
          </span>
          <span className="absolute inset-0 grid place-items-center rounded-3xl border-2 border-primary/40 bg-card p-5 text-center text-lg leading-relaxed [backface-visibility:hidden] [transform:rotateY(180deg)]">
            {card.back}
          </span>
        </span>
      </button>
      <div className={cn("grid grid-cols-2 gap-2 transition", !flipped && "pointer-events-none opacity-40")}>
        <button type="button" disabled={!flipped} onClick={() => answer(false)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-danger/30 bg-danger-soft font-semibold text-danger">
          <ThumbsDown className="size-4" /> {labels.didntKnow}
        </button>
        <button type="button" disabled={!flipped} onClick={() => answer(true)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-success/30 bg-success-soft font-semibold text-success">
          <ThumbsUp className="size-4" /> {labels.knew}
        </button>
      </div>
    </div>
  );
}
