"use client";

import { useState } from "react";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { CLAUSES, JOBS, PARTS, runs, SENTENCES, wordsOf, type Job } from "@/lib/eng2/sentences";
import { cn } from "@/lib/utils";

/*
 * The sentence lab: touch a word or a part and see what it does and why; or name the jobs yourself first.
 * The sentences are ours, taken apart by hand (lib/eng2/sentences.ts).
 */
type S = { mode: "word" | "part" | "clause"; n: number; on: number; quiz: boolean };
const START: S = { mode: "part", n: 0, on: 0, quiz: false };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "এক শব্দ, দুই কাজ", ask: "এই sentence-এ **fast** দুবার আছে। দুটিতেই চাপ দাও। কাজ কি একই?", see: "প্রথমটি বলছে **কীভাবে** দৌড়ায়: adverb। দ্বিতীয়টি বলছে **কেমন** runner: adjective। শব্দ নয়, জায়গা দেখে কাজ চিনতে হয়।", set: { mode: "word", n: 7, on: 2, quiz: false } },
  { title: "Object, না complement?", ask: "**an honest man** অংশে চাপ দাও। father আর man কি একজন?", see: "একজনই। মাঝে = বসানো যায়, তাই complement। *He met an honest man* হলে দুজন আলাদা, তখন object।", set: { mode: "part", n: 2, on: 2, quiz: false } },
  { title: "মাঝখানে লুকানো clause", ask: "Clause খুলে দেখো main clause কোথায় ভাঙল।", see: "**who is singing** মাঝে ঢুকেছে। সেটি সরালে থাকে *The girl is my sister*, পুরো একটি sentence।", set: { mode: "clause", n: 11, on: 1, quiz: false } },
];

export function SentenceLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const [said, setSaid] = useState<Record<number, Job>>({});
  const it = SENTENCES[s.n] ?? SENTENCES[0];
  const words = wordsOf(it);
  const quiz = s.mode === "word" && s.quiz;
  const segs =
    s.mode === "word"
      ? words.map((w) => ({ text: w.text, name: JOBS[w.job].name, why: w.why }))
      : s.mode === "part"
        ? runs(it.parts).map((r) => ({ text: words.slice(r.from, r.to).map((w) => w.text).join(" "), ...PARTS[r.id] }))
        : runs(it.clauses).map((r) => ({ text: words.slice(r.from, r.to).map((w) => w.text).join(" "), name: CLAUSES[r.id].name, why: r.say ? `${CLAUSES[r.id].why} বলছে ${r.say}।` : CLAUSES[r.id].why }));
  const on = Math.min(s.on, segs.length - 1);
  const cur = segs[on];
  const shown = !quiz || said[on] !== undefined;
  const right = words.filter((w, i) => said[i] === w.job).length;
  const pick = (p: Partial<S>) => {
    if (p.n !== undefined || p.quiz !== undefined || p.mode !== undefined) setSaid({});
    set(p);
  };
  const reading: Reading = [["Sentence", words.map((w) => w.text).join(" ")], ...(shown ? ([[cur.text, cur.name]] as Reading) : [])];
  return (
    <Bench lab="sentence" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => pick({ mode, on: 0 })} options={[["part", "Sentence-এর অংশ"], ["word", "Parts of Speech"], ["clause", "Clause"]] as const} />
        <div>
          <span className={label}>একটি sentence বেছে নাও</span>
          <div className={chipRow} role="group" aria-label="Sentence">
            {SENTENCES.map((x, i) => (
              <button key={i} type="button" lang="en" aria-pressed={i === s.n} onClick={() => pick({ n: i, on: 0 })} className={chip(i === s.n)}>{wordsOf(x).slice(0, 3).map((w) => w.text).join(" ")}{wordsOf(x).length > 3 && " …"}</button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border px-3 py-4 sm:px-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="চাপ দিয়ে দেখো">
            {segs.map((x, i) => {
              const open = !quiz || said[i] !== undefined;
              const ok = quiz && open ? said[i] === words[i].job : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === on}
                  onClick={() => set({ on: i })}
                  className={cn(
                    "flex min-h-14 min-w-12 max-w-full flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 text-center transition active:scale-95",
                    i === on ? "border-foreground bg-foreground text-background" : ok === false ? "border-danger bg-danger-soft" : ok ? "border-success bg-success-soft" : "border-border hover:bg-muted/60",
                  )}
                >
                  <span className="font-semibold" lang="en">{x.text}</span>
                  <span className={cn("text-xs", i === on ? "text-background/75" : "text-muted-foreground")}>{open ? x.name : "?"}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{it.bn}</p>
        </div>
        {s.mode === "word" && <Seg value={s.quiz ? "q" : "s"} onChange={(x) => pick({ quiz: x === "q", on: 0 })} options={[["s", "দেখাও"], ["q", "নিজে চেনো"]] as const} />}
        {quiz && !shown && (
          <div>
            <span className={label}>“{cur.text}” শব্দটির কাজ কী?</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Parts of Speech">
              {(Object.keys(JOBS) as Job[]).map((j) => (
                <button key={j} type="button" onClick={() => setSaid((x) => ({ ...x, [on]: j }))} className={chip(false)}>{JOBS[j].name}</button>
              ))}
            </div>
          </div>
        )}
        <div aria-live="polite">
          {shown && (
            <div className="rounded-2xl bg-foreground px-4 py-3 text-background">
              <p className="text-lg font-bold leading-snug"><span lang="en">{cur.text}</span>: {cur.name}</p>
              <p className="mt-1 text-sm text-background/75">
                {quiz && (said[on] === words[on].job ? "ঠিক ধরেছ। " : `তুমি বলেছ ${JOBS[said[on]].name}। `)}
                {cur.why}
              </p>
            </div>
          )}
          {quiz && Object.keys(said).length === words.length && <p className="mt-2 text-sm font-semibold">{words.length.toLocaleString("bn-BD")}টির মধ্যে {right.toLocaleString("bn-BD")}টি ঠিক।</p>}
        </div>
        <p className="rounded-2xl bg-muted/60 px-4 py-2.5 text-sm"><b>{it.kind} sentence:</b> {it.note}</p>
        <p className="text-xs text-muted-foreground">sentence-গুলো আমাদের হাতে ভাঙা। নিজের sentence লেখার ঘর নেই, কারণ যন্ত্রের আন্দাজ ভুল শেখাতে পারে।</p>
      </div>
    </Bench>
  );
}
