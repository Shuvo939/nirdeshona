"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { LINK_TEXTS, wordsOfLink } from "@/lib/eng2/links";
import { cn } from "@/lib/utils";

/*
 * The link lab: touch a pronoun, then the noun it stands for, and an arrow is drawn between them; or say that it
 * cannot be told. The texts are ours (lib/eng2/links.ts). Buttons only, so it works by keyboard too.
 */
type S = { n: number };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "দুজন ছেলে, একটি he", ask: "**he**-এর তীর কার দিকে টানবে? দুজনকেই চেষ্টা করো।", see: "দুজনের দিকেই টানা যায়। তাই এটি **অস্পষ্ট**। he-এর জায়গায় নামটি লিখতে হয়।", set: { n: 1 } },
  { title: "অর্থ দেখে চেনা", ask: "**they** কি The girls, না the plants? কোন শব্দটি বলে দিল?", see: "**dry**। মেয়েরা নয়, গাছ শুকায়। কাছের শব্দের অর্থও সংকেত।", set: { n: 2 } },
  { title: "noun-ই নেই", ask: "**This** কোন noun-এর দিকে যায়?", see: "কোনোটির দিকে নয়। এটি পুরো কথাটিকে বোঝাচ্ছে। **This habit** লিখলে পরিষ্কার।", set: { n: 9 } },
];
type Arc = { d: string; tone: string; key: number };

export function LinkLab(props: Partial<S>) {
  const bench = useBench<S>({ n: 0, ...props });
  const { s, set } = bench;
  const it = LINK_TEXTS[s.n] ?? LINK_TEXTS[0];
  const words = wordsOfLink(it);
  const pros = words.flatMap((w, i) => (w.to ? [i] : []));
  const [said, setSaid] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const id = (i: number) => `${s.n}.${i}`;
  // The pronoun in hand: the one touched, else the first without an answer.
  const hand = pros.find((i) => held === id(i)) ?? pros.find((i) => said[id(i)] === undefined);
  const answer = (to: string) => {
    if (hand === undefined) return;
    setSaid((x) => ({ ...x, [id(hand)]: to }));
    setHeld(id(hand));
  };
  const done = pros.every((i) => said[id(i)] !== undefined);
  const right = pros.filter((i) => said[id(i)] === words[i].to).length;
  const shown = hand !== undefined && said[id(hand)] !== undefined ? hand : null;

  const box = useRef<HTMLDivElement>(null);
  const [arcs, setArcs] = useState<Arc[]>([]);
  const drawn = JSON.stringify([s.n, said]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const o = el.getBoundingClientRect();
      const mid = (i: number) => {
        const r = el.querySelector(`[data-w="${i}"]`)!.getBoundingClientRect();
        return { x: r.left - o.left + r.width / 2, y: r.top - o.top };
      };
      const [n, all] = JSON.parse(drawn) as [number, Record<string, string>];
      const ws = wordsOfLink(LINK_TEXTS[n] ?? LINK_TEXTS[0]);
      setArcs(
        ws.flatMap((w, i) => {
          const to = all[`${n}.${i}`];
          const j = to ? ws.findIndex((x) => x.noun === to) : -1;
          if (!w.to || j < 0) return [];
          const a = mid(i);
          const b = mid(j);
          const up = Math.min(a.y, b.y) - 22;
          return [{ key: i, tone: w.to === to ? "text-success" : "text-danger", d: `M${a.x} ${a.y - 1}C${a.x} ${up} ${b.x} ${up} ${b.x} ${b.y - 3}` }];
        }),
      );
    };
    draw();
    const w = new ResizeObserver(draw);
    w.observe(el);
    return () => w.disconnect();
  }, [drawn]);

  const reading: Reading = [["লেখা", words.map((w) => w.text).join("")], ["ঠিক", `${right}/${pros.length}`]];
  return (
    <Bench lab="link" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>একটি লেখা বেছে নাও</span>
          <div className={chipRow} role="group" aria-label="লেখা">
            {LINK_TEXTS.map((x, i) => (
              <button key={i} type="button" aria-pressed={i === s.n} onClick={() => { setHeld(null); set({ n: i }); }} className={chip(i === s.n)}>{(i + 1).toLocaleString("bn-BD")}</button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border px-3 pb-4 pt-7 sm:px-5">
          <div ref={box} className="relative">
            <p lang="en" className="text-[17px] font-medium leading-[3.4]">
              {words.map((w, i) => {
                if (w.noun) return <button key={i} data-w={i} type="button" onClick={() => answer(w.noun!)} disabled={hand === undefined} className="rounded-xl border border-border bg-muted px-2 py-1 font-semibold leading-snug transition active:scale-95">{w.text}</button>;
                if (!w.to) return <span key={i}>{w.text}</span>;
                const a = said[id(i)];
                return (
                  <button
                    key={i}
                    data-w={i}
                    type="button"
                    aria-pressed={i === hand}
                    onClick={() => setHeld(id(i))}
                    className={cn("rounded-xl px-2 py-1 font-bold leading-snug transition active:scale-95", a === undefined ? "bg-foreground text-background" : a === w.to ? "bg-success-soft text-success" : "bg-danger-soft text-danger", i === hand && "outline-2 outline-offset-2 outline-foreground")}
                  >
                    {w.text}
                  </button>
                );
              })}
            </p>
            <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
              {arcs.map((a) => (
                <g key={a.key} className={a.tone}>
                  <path d={a.d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
                  <circle cx={a.d.split(" ").at(-2)} cy={a.d.split(" ").at(-1)} r={4} fill="currentColor" />
                </g>
              ))}
            </svg>
          </div>
        </div>
        {hand !== undefined && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm"><b lang="en">{words[hand].text}</b> কার বদলে বসেছে? সেই noun-এ চাপ দাও।</p>
            <button type="button" onClick={() => answer("?")} className={chip(said[id(hand)] === "?")}>বোঝা যায় না</button>
          </div>
        )}
        {shown !== null && (
          <p role="status" className={cn("rounded-2xl px-4 py-3 text-[15px]", said[id(shown)] === words[shown].to ? "bg-success-soft" : "bg-danger-soft")}>
            <b>{said[id(shown)] === words[shown].to ? "ঠিক।" : "আবার ভাবো।"}</b> {said[id(shown)] === words[shown].to ? words[shown].why : "একজন না অনেক, মানুষ না জিনিস, আর অর্থ মেলে কি না দেখো।"}
          </p>
        )}
        {done && it.fix && (
          <div className="rounded-2xl bg-foreground px-4 py-3 text-background">
            <p className="text-xs font-semibold text-background/70">পরিষ্কার করে লিখলে (একটি উপায়)</p>
            <p className="text-lg font-bold leading-snug" lang="en">{it.fix}</p>
          </div>
        )}
      </div>
    </Bench>
  );
}
