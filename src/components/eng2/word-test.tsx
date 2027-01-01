"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Seg } from "@/components/course-kit/bench";
import { ArrowRight, Check, Clock, X } from "@/components/icons";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { confirmNow } from "@/components/ui/confirm";
import { paperName, WORD_LIST, WORD_ROWS } from "@/lib/eng2/board-words";
import { judgeWord, wordOf } from "@/lib/eng2/vocab";
import { askPairs, askPaper, askSheet, byYear, inSource, mixed, WORD_MARK, type Pair, type Side, type Source, type WordAsk } from "@/lib/eng2/word-practice";
import { cn } from "@/lib/utils";

import { bigBtn, bn, SOURCE_NAMES, type Mine } from "./word-kit";

/* The test of the synonym and antonym studio: a board's own question, or words, side, number and way chosen by the learner. */
type Way = "sheet" | "pairs";
type Test = { title: string; asks: WordAsk[]; seconds: number; /** A board's own question, kept as it was. */ paper?: boolean } | { title: string; pairs: Pair[]; side: Side };
const YEARS = byYear(WORD_ROWS);
const SIDE: Record<Side, string> = { same: "synonym", opposite: "antonym" };
const digits = (y: number) => bn(y).replace(/,/g, "");
/** Eight minutes for ten words, as the lesson advises. */
const SECONDS = 48;
const chance = () => Math.random();

export function WordTest({ mine, open }: { mine: Mine; open: (w: string) => void }) {
  const [test, setTest] = useState<Test | null>(null);
  const [year, setYear] = useState(YEARS[0][0]);
  const [from, setFrom] = useState<Source>("often");
  const [side, setSide] = useState<Side | "both">("both");
  const [most, setMost] = useState(10);
  const [way, setWay] = useState<Way>("sheet");
  const [timed, setTimed] = useState(false);
  const rows = useMemo(() => WORD_LIST.filter((x) => inSource(x, from, mine.hard, mine.cards) && (side !== "opposite" || x.opposite.length)), [from, side, mine.hard, mine.cards]);
  const papers = YEARS.find(([y]) => y === year)![1];
  const make = (): Test => {
    const title = SOURCE_NAMES.find(([id]) => id === from)![1];
    if (way === "pairs") {
      const s: Side = side === "both" ? (chance() < 0.5 ? "same" : "opposite") : side;
      return { title, side: s, pairs: askPairs(rows, s, chance) };
    }
    const asks = askSheet(rows, side, most, chance);
    return { title, asks, seconds: timed ? asks.length * SECONDS : 0 };
  };
  if (test && "asks" in test) return <Sheet key={test.asks.map((a) => a.w).join()} test={test} mine={mine} open={open} again={(asks) => setTest({ ...test, asks, seconds: test.seconds && asks.length * SECONDS })} fresh={test.paper ? undefined : () => setTest(make())} done={() => setTest(null)} />;
  if (test) return <Pairs key={test.pairs.map((a) => a.w).join()} pairs={test.pairs} side={test.side} mine={mine} again={() => setTest(make())} done={() => setTest(null)} />;
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div>
          <h4 className="text-lg font-bold">আসল বোর্ড প্রশ্নের শব্দ</h4>
          <p className="text-sm text-muted-foreground">সেই বছর যে শব্দ, যে ক্রমে, যত নম্বরে এসেছিল, ঠিক তেমনই। প্রতিটি আধা নম্বর।</p>
        </div>
        <div className={chipRow} role="group" aria-label="সাল">
          {YEARS.map(([y]) => <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className={chip(year === y)}>{digits(y)}</button>)}
        </div>
        <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
          {papers.map((r) => {
            const name = r.ids.map((id) => paperName(id).replace(/ ২০[০-৯]{2}$/, "")).join(", ");
            return (
              <li key={r.ids[0]}>
                <button type="button" onClick={() => setTest({ title: `${name} ${digits(year)}`, asks: askPaper(r), seconds: 0, paper: true })} className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border px-3.5 py-3 text-left transition hover:bg-muted/50 active:scale-[.99]">
                  <span className="min-w-0"><b className="block">{name}</b><span className="text-sm text-muted-foreground">{bn(r.words.length)}টি শব্দ, {bn(r.words.length * WORD_MARK)} নম্বর</span></span>
                  <ArrowRight className="size-4 shrink-0 max-sm:hidden" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="flex flex-col gap-4 border-t border-border pt-5">
        <div>
          <h4 className="text-lg font-bold">নিজের মতো সাজাও</h4>
          <p className="text-sm text-muted-foreground">এখনকার বোর্ড প্রশ্নে থাকে ১০টি শব্দ, ৫ নম্বর।</p>
        </div>
        <Seg title="কোন শব্দ থেকে" value={from} options={SOURCE_NAMES} onChange={setFrom} />
        <Seg title="কী লিখবে" value={side} options={[["both", "দুটোই, বোর্ডের মতো"], ["same", "শুধু synonym"], ["opposite", "শুধু antonym"]] as const} onChange={setSide} />
        <Seg title="কীভাবে" value={way} options={[["sheet", "খাতার মতো লেখো"], ["pairs", "জোড়া মেলাও"]] as const} onChange={setWay} />
        {way === "sheet" && (
          <>
            <Seg title="কয়টি শব্দ" value={most} options={[5, 10, 14, 20, 30].map((n) => [n, bn(n)] as const)} onChange={setMost} />
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3">
              <span><b className="block text-[15px]">সময় ধরে</b><span className="text-sm text-muted-foreground">{bn(Math.round((most * SECONDS) / 60))} মিনিট, শেষ হলে নিজেই জমা</span></span>
              <input type="checkbox" role="switch" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="size-5 accent-foreground" />
            </label>
          </>
        )}
        <button type="button" disabled={rows.length < (way === "pairs" ? 6 : 1)} onClick={() => setTest(make())} className={cn(bigBtn, "flex-none bg-go text-white")}>শুরু করো</button>
        {rows.length < (way === "pairs" ? 6 : most) && <p className="text-sm text-muted-foreground" role="status">{rows.length ? `এই বাছাইয়ে ${bn(rows.length)}টি শব্দ আছে।` : "এই বাছাইয়ে এখনো কোনো শব্দ নেই।"}</p>}
      </section>
    </div>
  );
}

const leave = (done: () => void) => void confirmNow({ title: "পরীক্ষা বাতিল করবে?", text: "লেখা উত্তরগুলো থাকবে না।", confirmLabel: "বাতিল করো" }, "bn").then((ok) => ok && done());

/** All the words on one sheet, as in the answer script: marked together, half a mark each. */
function Sheet({ test, mine, open, again, fresh, done }: { test: { title: string; asks: WordAsk[]; seconds: number }; mine: Mine; open: (w: string) => void; again: (asks: WordAsk[]) => void; fresh?: () => void; done: () => void }) {
  const { asks } = test;
  const [text, setText] = useState<string[]>(() => asks.map(() => ""));
  const [told, setTold] = useState<("ok" | "no" | "unsure")[] | null>(null);
  const [left, setLeft] = useState(test.seconds);
  const top = useRef<HTMLDivElement>(null);
  const hand = () => {
    if (told) return;
    const r = asks.map((a, i) => judgeWord(`${a.w}:${a.side}`, text[i]));
    setTold(r);
    mine.learn(asks.flatMap((a, i) => (r[i] === "unsure" ? [] : [{ w: a.w, ok: r[i] === "ok" }])), { right: r.filter((x) => x === "ok").length, of: asks.length });
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const handRef = useRef(hand);
  useEffect(() => {
    handRef.current = hand;
  });
  const running = test.seconds > 0 && !told;
  useEffect(() => {
    if (!running) return;
    const end = performance.now() + test.seconds * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setLeft(s);
      if (!s) {
        clearInterval(t);
        handRef.current();
      }
    }, 500);
    return () => clearInterval(t);
  }, [running, test.seconds]);
  const right = told?.filter((x) => x === "ok").length ?? 0;
  const unsure = told?.filter((x) => x === "unsure").length ?? 0;
  const wrong = told ? asks.filter((_, i) => told[i] === "no") : [];
  const filled = text.filter((t) => t.trim()).length;
  return (
    <form ref={top as never} onSubmit={(e) => (e.preventDefault(), hand())} className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><b className="block truncate">{test.title}</b><span className="text-sm text-muted-foreground">{bn(asks.length)}টি শব্দ, {bn(asks.length * WORD_MARK)} নম্বর</span></div>
        {running && <span role="timer" className={cn("inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-semibold tabular-nums", left <= 60 && "bg-danger-soft")}><Clock className="size-4" /> {bn(Math.floor(left / 60))}:{bn(left % 60).padStart(2, "০")}</span>}
        <button type="button" onClick={() => (told || !filled ? done() : leave(done))} aria-label="পরীক্ষা বন্ধ করো" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><X className="size-4" /></button>
      </div>
      {told && (
        <div role="status" className="rounded-2xl bg-muted px-4 py-4 text-center">
          <p className="text-3xl font-bold tabular-nums">{bn(right * WORD_MARK)}/{bn(asks.length * WORD_MARK)}</p>
          <p className="mt-1 text-sm">{right === asks.length ? "সবগুলো ঠিক হয়েছে।" : `${bn(right)}টি ঠিক${wrong.length ? `, ${bn(wrong.length)}টি আবার দেখো` : ""}${unsure ? `, ${bn(unsure)}টি নিজে মিলিয়ে নাও` : ""}।`}</p>
        </div>
      )}
      <ol className="flex flex-col divide-y divide-border rounded-2xl border border-border">
        {asks.map((a, i) => {
          const r = told?.[i];
          const x = wordOf(a.w)!;
          return (
            <li key={`${a.w}${i}`} className={cn("flex flex-col gap-2 px-4 py-3", r === "ok" && "bg-success-soft", r === "no" && "bg-danger-soft", r === "unsure" && "bg-warning-soft")}>
              <label className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <span lang="en" className="sm:w-1/2"><span className="mr-2 text-muted-foreground">({String.fromCharCode(97 + (i % 26))})</span><b className="text-[17px]">{a.w}</b> <span className="text-sm">({SIDE[a.side]})</span></span>
                <input value={text[i]} readOnly={!!told} onChange={(e) => setText(text.map((t, j) => (j === i ? e.target.value.slice(0, 40) : t)))} lang="en" spellCheck={false} autoCapitalize="none" autoComplete="off" aria-label={`${a.w}, ${SIDE[a.side]}`} className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[16px] outline-none focus:border-foreground/40 sm:flex-1" />
              </label>
              {r && (
                <div className="text-sm">
                  <p>{x.bn}। {r === "ok" ? "আরও হতে পারত: " : "ঠিক উত্তর: "}<b lang="en">{x[a.side].slice(0, 5).join(", ")}</b></p>
                  {r === "unsure" && <p className="mt-1">তোমার শব্দটি আমাদের তালিকায় নেই, তাই ভুল বলছি না। অভিধানে মিলিয়ে নাও। <button type="button" onClick={() => (setTold(told!.map((t, j) => (j === i ? "ok" : t))), mine.learn([{ w: a.w, ok: true }]))} className="font-semibold underline underline-offset-4">মিলিয়েছি, ঠিক</button></p>}
                  <button type="button" onClick={() => open(a.w)} className="mt-1 font-semibold underline underline-offset-4">শব্দটি দেখো</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {told ? (
        <div className="grid gap-2 sm:flex">
          {wrong.length > 0 && <button type="button" onClick={() => again(mixed(wrong, chance))} className={cn(bigBtn, "bg-foreground text-background")}>ভুলগুলো আবার</button>}
          {fresh && <button type="button" onClick={fresh} className={cn(bigBtn, "bg-go text-white")}>নতুন শব্দ</button>}
          <button type="button" onClick={done} className={cn(bigBtn, "bg-muted")}>শেষ</button>
        </div>
      ) : (
        <button type="submit" disabled={!filled} className={cn(bigBtn, "flex-none bg-foreground text-background")}>উত্তর মেলাও ({bn(filled)}/{bn(asks.length)})</button>
      )}
    </form>
  );
}

/** Six words and their six answers: touch one of each; a pair that fits leaves, one that does not is told. */
function Pairs({ pairs, side, mine, again, done }: { pairs: Pair[]; side: Side; mine: Mine; again: () => void; done: () => void }) {
  const [right] = useState(() => mixed(pairs, chance));
  const [word, setWord] = useState("");
  const [to, setTo] = useState("");
  const [joined, setJoined] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [told, setTold] = useState("");
  const press = (w: string, a: string) => {
    setWord(w);
    setTo(a);
    setTold("");
    if (!w || !a) return;
    const ok = pairs.some((p) => p.w === w && p.to === a);
    setWord("");
    setTo("");
    if (!ok) {
      setMissed([...new Set([...missed, w])]);
      return setTold(`${w} আর ${a} মেলে না।`);
    }
    setTold(`${w} → ${a}, ঠিক।`);
    const now = [...joined, w];
    setJoined(now);
    if (now.length === pairs.length) mine.learn(pairs.map((p) => ({ w: p.w, ok: !missed.includes(p.w) })));
  };
  const cell = (on: boolean, off: boolean) => cn("h-12 w-full truncate rounded-xl border px-3 font-semibold transition active:scale-[.98]", off ? "border-transparent bg-success-soft" : on ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted/50");
  const all = joined.length === pairs.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <b>শব্দের সাথে তার {SIDE[side]} মেলাও</b>
        <button type="button" onClick={done} aria-label="বন্ধ করো" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><X className="size-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-3" lang="en">
        <ul className="flex flex-col gap-2">{pairs.map((p) => <li key={p.w}><button type="button" disabled={joined.includes(p.w)} aria-pressed={word === p.w} onClick={() => press(p.w, to)} className={cell(word === p.w, joined.includes(p.w))}>{p.w}</button></li>)}</ul>
        <ul className="flex flex-col gap-2">{right.map((p) => <li key={p.to}><button type="button" disabled={joined.includes(p.w)} aria-pressed={to === p.to} onClick={() => press(word, p.to)} className={cell(to === p.to, joined.includes(p.w))}>{p.to}</button></li>)}</ul>
      </div>
      <p role="status" className="min-h-6 text-center text-[15px]">{all ? <span className="inline-flex items-center gap-2 font-semibold"><Check className="size-4" /> {missed.length ? `সব মিলেছে। ${bn(missed.length)}টি শব্দ কঠিন তালিকায় রাখা হলো।` : "এক চেষ্টাতেই সব মিলেছে।"}</span> : told}</p>
      {all && <div className="flex gap-2"><button type="button" onClick={done} className={cn(bigBtn, "bg-muted")}>শেষ</button><button type="button" onClick={again} className={cn(bigBtn, "bg-go text-white")}>আরও ছয়টি</button></div>}
    </div>
  );
}
