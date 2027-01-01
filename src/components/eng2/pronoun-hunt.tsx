"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import type { SetResult } from "@/lib/eng2/marking";
import { asIn, MOST, pieces } from "@/lib/eng2/pronouns";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const T = {
  bn: { passage: "Passage, তীর চিহ্নের বোতামে শব্দ থেকে শব্দে যাও", write: "{x}-এর জায়গায়", full: "একসঙ্গে {n}টির বেশি শব্দ বদলানো যায় না। আগে একটি বাদ দাও।", undo: "আগের মতো করো" },
  en: { passage: "The passage; arrow keys go from word to word", write: "Instead of {x}", full: "You can change {n} words at most. Put one back first.", undo: "Put back" },
};

/** A passage with wrong words in it: any word can be chosen, as on paper. A chosen one is struck out and gets a field beside it. */
export function PronounHunt({ passage, picked, onPick, result, locale }: { passage: string; picked: Record<number, string>; onPick: (p: Record<number, string>) => void; result: SetResult | null; locale: Locale }) {
  const t = T[locale];
  const [full, setFull] = useState(false);
  // One word at a time is in the tab order; the arrows go on from it.
  const [here, setHere] = useState(0);
  const box = useRef<HTMLParagraphElement>(null);
  const touch = (n: number) => {
    const next = { ...picked };
    if (n in next) delete next[n];
    else if (Object.keys(next).length >= MOST) return setFull(true);
    else next[n] = "";
    setFull(false);
    setHere(n);
    onPick(next);
  };
  const move = (e: KeyboardEvent, n: number) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const to = by && box.current?.querySelector<HTMLElement>(`[data-w="${n + by}"]`);
    if (!to) return;
    e.preventDefault();
    setHere(n + by);
    to.focus();
  };
  if (result)
    return (
      <p lang="en" className="text-[17px] leading-[2.2]">
        {pieces(passage).map((x, i) => {
          const g = x.n === undefined ? undefined : result.gaps.find((y) => y.at === x.n);
          if (!g) return <span key={i}>{x.text}</span>;
          return (
            <span key={i}>
              <s className="text-muted-foreground">{x.text}</s> <b className={cn("rounded-lg px-1.5 py-1 box-decoration-clone", g.right ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{g.right ? asIn(x.text, g.given.trim()) : g.answers[0]}</b>
            </span>
          );
        })}
      </p>
    );
  return (
    <>
      <p ref={box} role="group" aria-label={t.passage} lang="en" className="select-none text-[17px] leading-[2.5]">
        {pieces(passage).map((x, i) => {
          if (x.n === undefined) return <span key={i}>{x.text}</span>;
          const n = x.n;
          const on = n in picked;
          return (
            <span key={i} className={on ? "whitespace-nowrap" : undefined}>
              <button type="button" data-w={n} tabIndex={n === here ? 0 : -1} aria-pressed={on} title={on ? t.undo : undefined} onKeyDown={(e) => move(e, n)} onClick={() => touch(n)} className={cn("-mx-0.5 rounded-lg px-0.5 py-1 leading-snug transition active:scale-95", on ? "bg-danger-soft text-danger line-through" : "hover:bg-muted")}>{x.text}</button>
              {on && (
                <input
                  autoFocus={!picked[n]}
                  value={picked[n]}
                  onChange={(e) => onPick({ ...picked, [n]: e.target.value })}
                  aria-label={t.write.replace("{x}", x.text)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={80}
                  className="mx-1 inline-block h-9 w-32 rounded-t-lg border-0 border-b-2 border-foreground/40 bg-muted/60 px-2 align-baseline font-semibold text-primary outline-none transition focus:border-foreground focus:bg-muted"
                />
              )}
            </span>
          );
        })}
      </p>
      {full && <p role="status" className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.full.replace("{n}", formatNumber(MOST, locale))}</p>}
    </>
  );
}
