"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { M } from "@/components/course-kit/maths-text";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { PLOTS, STAGES } from "@/lib/eng1/lab-texts";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/* The story lab: one way out of three for the beginning, the trouble, the turn and the end. Each choice says why the story goes on or stops. */
type S = { plot: number; picks: number[] };
const NONE = [-1, -1, -1, -1];
/** The three ways in an order that does not always put the right one first; the same every time. */
const ORDER = [[1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0]];
const bn = (x: number) => formatNumber(x, "bn");
const EXPERIMENTS: Experiment<S>[] = [
  { title: "সমস্যা না এলে", ask: "**সমস্যা** ঘরে ভাত খেয়ে ঘুমানোর sentence বসানো আছে। গল্পটি পড়ে দেখো, এরপর কী হবে জানতে ইচ্ছে করছে?", see: "না। বাধা না এলে গল্প থেমে যায়। ঝড়ের sentence বসালে কৌতূহল জাগে।", set: { plot: 0, picks: [0, 1, -1, -1] } },
  { title: "নায়ক কিছু না করলে", ask: "**মোড়** ঘরে ঝড় নিজে থেকে থেমে গেছে। গল্পে Babu-র কাজ কী রইল?", see: "কিছুই না। মোড়ে নায়ককে কিছু করতে হয়, নইলে শিক্ষাটি আসে না।", set: { plot: 0, picks: [0, 0, 2, -1] } },
  { title: "স্বপ্ন ছিল", ask: "শেষটি **It was only a dream**। পড়ে কেমন লাগল?", see: "আগের সব ঘটনা বাতিল হয়ে গেল। পরীক্ষক এই শেষ অসংখ্যবার দেখেছেন, এড়িয়ে চলো।", set: { plot: 1, picks: [0, 0, 0, 2] } },
];

export function PlotLab(props: Partial<S>) {
  const bench = useBench<S>({ plot: 0, picks: NONE, ...props });
  const { s, set } = bench;
  const i = PLOTS[s.plot] ? s.plot : 0;
  const x = PLOTS[i];
  const right = s.picks.filter((p, k) => p >= 0 && x.stages[k][p].ok).length;
  const reading: Reading = [["ঠিক ধাপ", bn(right)], ["বাছা হয়েছে", bn(s.picks.filter((p) => p >= 0).length)]];
  // A step opens when the one before it goes on.
  const open = (k: number) => s.picks.slice(0, k).every((p) => p >= 0);
  return (
    <Bench lab="plot" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>গল্প</span>
          <div className={chipRow} role="group" aria-label="গল্প">
            {PLOTS.map((t, k) => <button key={t.name} type="button" aria-pressed={k === i} onClick={() => set({ plot: k, picks: NONE })} className={chip(k === i)}>{t.name}</button>)}
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <ol className="flex flex-col gap-4">
            {STAGES.map(([name, hint], k) => (
              <li key={name} className={cn("transition", !open(k) && "pointer-events-none opacity-40")} inert={!open(k)}>
                <p className="flex items-baseline gap-2"><b>{bn(k + 1)}. {name}</b><span className="text-sm text-muted-foreground">{hint}</span></p>
                <div className="mt-1.5 flex flex-col gap-1.5" role="group" aria-label={name}>
                  {ORDER[(i + k) % ORDER.length].map((c) => {
                    const on = s.picks[k] === c;
                    const o = x.stages[k][c];
                    return (
                      <div key={c}>
                        <button type="button" lang="en" aria-pressed={on} onClick={() => set({ picks: s.picks.map((y, j) => (j === k ? c : y)) })} className={cn("w-full rounded-2xl border px-3.5 py-2.5 text-left text-[15px] leading-relaxed transition active:scale-[.99]", on ? (o.ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border hover:border-foreground/40")}>{o.t}</button>
                        {on && <p role="status" className={cn("mt-1 px-3.5 text-sm", o.ok ? "text-success" : "text-danger")}><M>{o.why}</M></p>}
                      </div>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl border border-border p-4 md:sticky md:top-20 md:self-start">
            <h4 lang="en" className="text-center font-bold">{right === 4 ? x.title : "…"}</h4>
            <p lang="en" className="mt-2 text-[15px] leading-relaxed">
              <b>{x.cue}</b>{" "}
              {s.picks.map((p, k) => p >= 0 && <span key={k} className={cn(!x.stages[k][p].ok && "underline decoration-danger decoration-wavy underline-offset-4")}>{x.stages[k][p].t} </span>)}
            </p>
            {right === 4 ? (
              <div role="status" className="mt-3 rounded-2xl bg-success-soft px-4 py-3">
                <p className="font-semibold">কাঠামো দাঁড়িয়ে গেছে। এই গল্পের শিক্ষা:</p>
                <p lang="en">{x.moral}</p>
                <p className="mt-1.5 text-sm">পরীক্ষায় প্রতিটি ধাপে আরও দু-তিনটি sentence যোগ করলে পুরো গল্প হয়ে যায়।</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">মোটা অক্ষরের অংশটি প্রশ্নে দেওয়া থাকে। বাকিটা তোমার বাছাইয়ে গড়ে উঠছে।</p>
            )}
          </div>
        </div>
      </div>
    </Bench>
  );
}
