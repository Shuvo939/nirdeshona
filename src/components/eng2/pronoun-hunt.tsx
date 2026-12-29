"use client";

import { useState } from "react";

import type { SetResult } from "@/lib/eng2/marking";
import { asIn, pieces } from "@/lib/eng2/pronouns";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const T = {
  bn: { write: "এর জায়গায়", full: "{n}টি বেছে নেওয়া হয়ে গেছে। আরেকটি বদলাতে হলে আগের একটিতে আবার চাপ দাও।", undo: "আগের মতো করো" },
  en: { write: "Instead of", full: "You have picked {n}. To change another, touch one of them again first.", undo: "Put back" },
};

/** The passage of a pronoun set: every pronoun can be touched, a touched one is struck out and gets a field beside it. */
export function PronounHunt({ passage, most, picked, onPick, result, locale }: { passage: string; most: number; picked: Record<number, string>; onPick: (p: Record<number, string>) => void; result: SetResult | null; locale: Locale }) {
  const t = T[locale];
  const [full, setFull] = useState(false);
  const touch = (n: number) => {
    const next = { ...picked };
    if (n in next) delete next[n];
    else if (Object.keys(next).length >= most) return setFull(true);
    else next[n] = "";
    setFull(false);
    onPick(next);
  };
  return (
    <>
      <p lang="en" className={cn("text-[17px]", result ? "leading-[2.2]" : "leading-[2.6]")}>
        {pieces(passage).map((x, i) => {
          if (x.n === undefined) return <span key={i}>{x.text}</span>;
          const n = x.n;
          if (result) {
            const g = result.gaps.find((y) => y.at === n);
            if (!g) return <span key={i}>{x.text}</span>;
            return (
              <span key={i}>
                <s className="text-muted-foreground">{x.text}</s> <b className={cn("rounded-lg px-1.5 py-1 box-decoration-clone", g.right ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{g.right ? asIn(x.text, g.given.trim()) : g.answers[0]}</b>
              </span>
            );
          }
          const on = n in picked;
          return (
            <span key={i} className={on ? "whitespace-nowrap" : undefined}>
              <button type="button" aria-pressed={on} title={on ? t.undo : undefined} onClick={() => touch(n)} className={cn("-my-1 rounded-lg px-1 py-1 leading-snug underline decoration-dotted decoration-foreground/40 underline-offset-4 transition active:scale-95", on ? "bg-danger-soft text-danger line-through" : "hover:bg-muted")}>{x.text}</button>
              {on && (
                <input
                  autoFocus={!picked[n]}
                  value={picked[n]}
                  onChange={(e) => onPick({ ...picked, [n]: e.target.value })}
                  aria-label={`${t.write} ${x.text}`}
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
      {full && !result && <p role="status" className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.full.replace("{n}", formatNumber(most, locale))}</p>}
    </>
  );
}
