"use client";

import { useState } from "react";

import { Markdown } from "@/components/content/markdown";
import { ArrowLeft, Check, RotateCcw } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { practiceText } from "@/lib/i18n/practice";

export type Flip = { id: string; front: string; back: string };

/** Saved questions as cards: the question, turn over, "I know it" or "again". Nothing is kept. */
export function SavedCards({ cards, lang, onClose }: { cards: Flip[]; lang: Locale; onClose: () => void }) {
  const T = practiceText(lang).saved;
  const n = (v: number) => formatNumber(v, lang);
  const [deck, setDeck] = useState(cards);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const card = deck[i];
  const missed = deck.filter((c) => !known.has(c.id));

  const deal = (list: Flip[]) => {
    setDeck(list);
    setI(0);
    setOpen(false);
    setKnown(new Set());
  };
  const mark = (ok: boolean) => {
    setKnown((s) => {
      const next = new Set(s);
      if (ok) next.add(card.id);
      else next.delete(card.id);
      return next;
    });
    setI(i + 1);
    setOpen(false);
  };
  const big = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold";

  return (
    <Overlay
      open
      onClose={onClose}
      side="bottom"
      title={T.cards}
      closeLabel={T.card.close}
      z={80}
      className="sm:max-w-xl"
      footer={
        <div className="flex gap-2 p-3">
          {!card ? (
            <>
              {missed.length > 0 && missed.length < deck.length && (
                <button type="button" onClick={() => deal(missed)} className={`${big} bg-muted`}>
                  <RotateCcw className="size-4" /> {T.card.retry}
                </button>
              )}
              <button type="button" onClick={() => deal(cards)} className={`${big} bg-foreground text-background`}>
                {T.card.all}
              </button>
            </>
          ) : open ? (
            <>
              <button type="button" onClick={() => mark(false)} className={`${big} bg-muted`}>
                <RotateCcw className="size-4" /> {T.card.again}
              </button>
              <button type="button" onClick={() => mark(true)} className={`${big} bg-foreground text-background`}>
                <Check className="size-4" /> {T.card.known}
              </button>
            </>
          ) : (
            <>
              <button type="button" disabled={!i} aria-label={T.card.prev} onClick={() => setI(i - 1)} className="grid size-12 shrink-0 place-items-center rounded-full bg-muted disabled:opacity-40">
                <ArrowLeft className="size-4" />
              </button>
              <button type="button" onClick={() => setOpen(true)} className={`${big} bg-foreground text-background`} data-flip>
                {T.card.flip}
              </button>
            </>
          )}
        </div>
      }
    >
      <div className="min-h-64 p-5" data-saved-cards>
        {card ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground tabular-nums">{T.card.of.replace("{i}", n(i + 1)).replace("{n}", n(deck.length))}</p>
            <Markdown className="prose-nd" math>{card.front}</Markdown>
            {open && (
              <div className="mt-5 rounded-2xl bg-muted p-4" data-card-back>
                <Markdown className="prose-nd" math>{card.back}</Markdown>
              </div>
            )}
          </>
        ) : (
          <div className="grid min-h-52 place-content-center text-center">
            <p className="text-lg font-semibold">{T.card.done}</p>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">{T.card.doneText.replace("{n}", n(deck.length)).replace("{k}", n(known.size))}</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
