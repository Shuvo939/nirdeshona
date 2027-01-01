"use client";

import { useState } from "react";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { Plus } from "@/components/icons";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { built, BUILDS } from "@/lib/eng2/builds";
import { cn } from "@/lib/utils";

/*
 * The modifier builder: a bare sentence with open places; take a card, choose its place, and the sentence grows.
 * A card in the wrong place comes back with the reason (lib/eng2/builds.ts).
 */
type S = { n: number; put: number[] };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "সবার আগে কে?", ask: "**Those, three, tall**: তিনটিই boys-এর আগে বসাও। কোন ক্রমে দাঁড়াল?", see: "**Those three tall boys**: দেখানোর শব্দ, সংখ্যা, তারপর বর্ণনা। এই ক্রম বদলায় না।", set: { n: 4, put: [] } },
  { title: "কে হাত ধরেছে?", ask: "**Holding my hand** বসাও। ধরেছে কে, the man না the road?", see: "শুরুর participle সব সময় কমার **ঠিক পরের noun**-এর কাজ: the man।", set: { n: 2, put: [] } },
  { title: "ছোট আগে, লম্বা পরে", ask: "এক শব্দের কার্ড আর লম্বা কার্ড কোথায় কোথায় বসছে, দেখো।", see: "**এক শব্দ noun-এর আগে, phrase noun-এর পরে।** little girl, girl in a red dress।", set: { n: 0, put: [] } },
];

export function ModifierLab(props: Partial<S>) {
  const bench = useBench<S>({ n: 0, put: [], ...props });
  const { s, set } = bench;
  const b = BUILDS[s.n] ?? BUILDS[0];
  const [held, setHeld] = useState<number | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; card: number } | null>(null);
  const go = (p: Partial<S>) => {
    setHeld(null);
    setSaid(null);
    set(p);
  };
  const place = (at: string) => {
    if (held === null || s.put.includes(held)) return;
    const ok = b.cards[held].at === at;
    setSaid({ ok, card: held });
    if (!ok) return;
    set({ put: [...s.put, held] });
    setHeld(null);
  };
  const all = s.put.length === b.cards.length;
  const reading: Reading = [["Sentence", built(b, s.put)], ["বসেছে", `${s.put.length}/${b.cards.length}`]];
  return (
    <Bench lab="modifier" bench={{ ...bench, set: go }} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>খালি sentence</span>
          <div className={chipRow} role="group" aria-label="Sentence">
            {BUILDS.map((x, i) => <button key={x.bare} type="button" lang="en" aria-pressed={i === s.n} onClick={() => go({ n: i, put: [] })} className={chip(i === s.n)}>{built(x, []).split(" ").slice(0, 4).join(" ")}</button>)}
          </div>
        </div>
        <div className="rounded-2xl border border-border px-3 py-4 sm:px-5">
          <p lang="en" className="flex flex-wrap items-center gap-x-1.5 gap-y-2.5 text-[17px] font-medium">
            {b.bare.split(/(\[[a-z]\])/).map((x, i) => {
              const at = x.match(/^\[([a-z])\]$/)?.[1];
              if (!at) return x.trim() ? <span key={i} className={/^[.,]/.test(x.trim()) ? "-ml-1.5" : undefined}>{x.trim()}</span> : null;
              return (
                <span key={i} className="inline-flex flex-wrap items-center gap-1.5">
                  {b.cards.map((c, j) => c.at === at && s.put.includes(j) && (
                    <button key={c.w} type="button" title="তুলে নাও" onClick={() => { setSaid(null); set({ put: s.put.filter((k) => k !== j) }); }} className="rounded-xl bg-success-soft px-2 py-1 font-semibold text-success transition active:scale-95">{c.w}</button>
                  ))}
                  <button type="button" aria-label={`জায়গা ${at}`} disabled={held === null} onClick={() => place(at)} className={cn("grid size-9 place-items-center rounded-xl border-2 border-dashed transition active:scale-95", held === null ? "border-border text-muted-foreground/50" : "border-foreground bg-muted")}><Plus className="size-4" /></button>
                </span>
              );
            })}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">{b.bn}</p>
        </div>
        {!all && (
          <div>
            <span className={label}>{held === null ? "একটি কার্ড নাও" : "এবার sentence-এ তার জায়গায় + চাপো"}</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="কার্ড">
              {b.cards.map((c, j) => !s.put.includes(j) && (
                <button key={c.w} type="button" aria-pressed={held === j} onClick={() => { setSaid(null); setHeld(held === j ? null : j); }} className={cn("rounded-2xl border px-3 py-2 text-left transition active:scale-95", held === j ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted/60")}>
                  <span lang="en" className="block font-semibold leading-snug">{c.w.replace(/^, |,$/g, "")}</span>
                  <span className={cn("block text-xs", held === j ? "text-background/75" : "text-muted-foreground")}>{c.kind}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {said && (
          <p role="status" className={cn("rounded-2xl px-4 py-3 text-[15px]", said.ok ? "bg-success-soft" : "bg-danger-soft")}>
            <b lang="en">{b.cards[said.card].w.replace(/^, |,$/g, "")}</b>: {said.ok ? b.cards[said.card].why : "এখানে নয়। কাকে বর্ণনা করছে, আগে সেটি খোঁজো।"}
          </p>
        )}
        {s.put.length > 0 && (
          <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
            <p className="text-xs font-semibold text-background/70">{all ? "পুরো sentence" : "এখন পর্যন্ত"}</p>
            <p className="text-lg font-bold leading-snug" lang="en">{built(b, s.put)}</p>
          </div>
        )}
      </div>
    </Bench>
  );
}
