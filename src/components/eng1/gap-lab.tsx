"use client";

import { useState } from "react";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { M } from "@/components/course-kit/maths-text";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { fits, GAP_TEXTS, KINDS, type Kind } from "@/lib/eng1/lab-texts";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/* The cloze lab: touch a gap and the words beside it that give it away light up; first say what kind of word goes in, then the word. */
type S = { text: number; at: number; kinds: (Kind | "")[]; words: string[]; signals: boolean };
const bn = (x: number) => formatNumber(x, "bn");
const empty = (i: number) => ({ kinds: GAP_TEXTS[i].gaps.map((): Kind | "" => ""), words: GAP_TEXTS[i].gaps.map(() => "") });
const EXPERIMENTS: Experiment<S>[] = [
  { title: "Noun, না Adjective?", ask: "তৃতীয় ফাঁকের আগে **looked very**। এখানে কোন ধরনের শব্দ বসবে?", see: "**very**-র পরে adjective। **tiredness** (noun) বা **tiredly** (adverb) বসালে মিলত না।", set: { text: 0, at: 2, signals: true, ...empty(0) } },
  { title: "Connector চেনা", ask: "দ্বিতীয় ফাঁকের দুই পাশের কথা পড়ো। একটি কি অন্যটির ফল?", see: "হ্যাঁ। ছাতা ছিল না, **তাই** সে দাঁড়াল: **so**। **because** বসালে উল্টো অর্থ হতো।", set: { text: 0, at: 1, signals: true, ...empty(0) } },
  { title: "সংকেত ছাড়া", ask: "সংকেত বন্ধ আছে। ছয়টি ফাঁক পূরণ করো, তারপর সংকেত চালু করে মেলাও।", see: "যে ফাঁকে ভুল হলো, তার দুই পাশের রঙিন শব্দগুলো আবার দেখো: উত্তর সেখানেই ছিল।", set: { text: 1, at: 0, signals: false, ...empty(1) } },
];

/** A piece of the passage with the signals of the gap in hand marked. */
function Piece({ text, near }: { text: string; near: string[] }) {
  const n = near.find((x) => text.includes(x));
  if (!n) return <>{text}</>;
  const at = text.indexOf(n);
  return <>{text.slice(0, at)}<mark data-near className="rounded-md bg-warning-soft px-0.5 font-semibold text-foreground">{n}</mark><Piece text={text.slice(at + n.length)} near={near.filter((x) => x !== n)} /></>;
}

export function GapLab(props: Partial<S>) {
  const bench = useBench<S>({ text: 0, at: 0, signals: true, ...empty(props.text ?? 0), ...props });
  const { s, set } = bench;
  const i = GAP_TEXTS[s.text] ? s.text : 0;
  const x = GAP_TEXTS[i];
  const g = x.gaps[s.at] ?? x.gaps[0];
  const [typed, setTyped] = useState("");
  const go = (at: number) => (set({ at }), setTyped(s.words[at] ?? ""));
  const kind = s.kinds[s.at];
  const word = s.words[s.at];
  const ok = word !== "" && fits(g, word);
  const right = x.gaps.filter((y, k) => fits(y, s.words[k] ?? "")).length;
  const reading: Reading = [["ঠিক ধরন", bn(x.gaps.filter((y, k) => y.kind === s.kinds[k]).length)], ["ঠিক শব্দ", bn(right)]];
  return (
    <Bench lab="gap" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>লেখা</span>
          <div className={chipRow} role="group" aria-label="লেখা">
            {GAP_TEXTS.map((t, k) => <button key={t.name} type="button" aria-pressed={k === i} onClick={() => (set({ text: k, at: 0, ...empty(k) }), setTyped(""))} className={chip(k === i)}>{t.name}</button>)}
            <button type="button" aria-pressed={s.signals} onClick={() => set({ signals: !s.signals })} className={`${chip(s.signals)} ml-auto`}>{s.signals ? "সংকেত চালু" : "সংকেত বন্ধ"}</button>
          </div>
        </div>
        <p lang="en" className="rounded-2xl bg-muted/50 px-4 py-3 text-[16px] leading-[2.3]">
          {x.pieces.map((p, k) => (
            <span key={k}>
              <Piece text={p} near={s.signals && (k === s.at || k === s.at + 1) ? g.near : []} />
              {k < x.gaps.length && (
                <button type="button" aria-pressed={k === s.at} aria-label={`ফাঁক ${bn(k + 1)}${s.words[k] ? `: ${s.words[k]}` : ""}`} onClick={() => go(k)} className={cn("mx-0.5 inline-flex h-8 min-w-16 items-center justify-center rounded-lg border-2 px-2 align-middle text-[15px] font-bold leading-none", k === s.at ? "border-foreground bg-card" : "border-border bg-card", s.words[k] && (fits(x.gaps[k], s.words[k]) ? "text-success" : "text-danger"))}>
                  {s.words[k] || <span className="text-sm font-semibold text-muted-foreground">{bn(k + 1)}</span>}
                </button>
              )}
            </span>
          ))}
        </p>
        <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
          <p className="font-bold">ফাঁক {bn(s.at + 1)}: কোন ধরনের শব্দ বসবে?</p>
          {s.signals && <p className="text-[15px]"><M>{g.say}</M></p>}
          <div className="flex flex-wrap gap-2" role="group" aria-label="শব্দের ধরন">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => set({ kinds: x.gaps.map((_, j) => (j === s.at ? k : (s.kinds[j] ?? ""))) })} className={cn(chip(kind === k), kind === k && (k === g.kind ? "bg-go text-white" : "bg-danger text-white"))}>{KINDS[k]}</button>
            ))}
          </div>
          {kind && kind !== g.kind && <p role="status" className="text-sm text-danger">এই জায়গায় {KINDS[kind]} বসে না। ফাঁকের ঠিক আগের আর পরের শব্দ দেখো।</p>}
          {kind === g.kind && (
            <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), typed.trim() && set({ words: x.gaps.map((_, j) => (j === s.at ? typed.trim().slice(0, 30) : (s.words[j] ?? ""))) }))}>
              <input lang="en" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="off" autoComplete="off" spellCheck={false} placeholder="এবার শব্দটি লেখো" aria-label={`ফাঁক ${bn(s.at + 1)}-এর শব্দ`} className="h-11 min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 text-[16px] outline-none focus:border-foreground/40" />
              <button type="submit" disabled={!typed.trim()} className="h-11 shrink-0 rounded-full bg-foreground px-5 font-semibold text-background disabled:opacity-40">বসাও</button>
            </form>
          )}
          {word && (
            <div role="status" className={cn("rounded-2xl px-4 py-3 text-[15px]", ok ? "bg-success-soft" : "bg-warning-soft")}>
              {ok ? <><M>{g.why}</M>{g.answers.length > 1 && <span className="mt-1 block text-sm">আরও চলে: <b lang="en">{g.answers.filter((a) => a !== word.toLowerCase()).slice(0, 5).join(", ")}</b></span>}</> : "ধরন ঠিক আছে, কিন্তু শব্দটি আমাদের তালিকায় নেই। অর্থ আর verb-এর tense আবার মেলাও।"}
            </div>
          )}
          {s.at + 1 < x.gaps.length && word && <button type="button" onClick={() => go(s.at + 1)} className={`${chip(false)} self-start`}>পরের ফাঁক</button>}
        </div>
        {right === x.gaps.length && <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 font-semibold">ছয়টিই ঠিক। এবার &quot;প্রশ্ন ধরে&quot; সেটে সংকেত ছাড়া চেষ্টা করো।</p>}
      </div>
    </Bench>
  );
}
