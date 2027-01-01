"use client";

import { useMemo, useState } from "react";

import { useStudySheet } from "@/components/course-kit/tools/shared";
import { Check, RotateCcw, Search, Volume2 } from "@/components/icons";
import { chip, chipRow, LabFrame, useLabUse } from "@/components/ict/labs/shared";
import { useListen } from "@/components/quotes/use-listen";
import { BOX_DAYS, nextCard } from "@/lib/eng2/vocab";
import { allCards, levelOf } from "@/lib/eng2/word-practice";
import { formatNumber } from "@/lib/i18n/config";
import type { Term } from "@/lib/ict/study-sheet";
import { cn } from "@/lib/utils";

/*
 * The words lab of the 1st Paper: every lesson's words, chapter by chapter, ten at a time, each coming back after a growing gap.
 * The words come from the lessons themselves; the cards are kept in the same store as the 2nd Paper's synonym studio, so a word
 * learnt there is known here. All of it stays in this browser.
 */
const CARDS = "eng2-vocab";
const bn = (x: number) => formatNumber(x, "bn");
const big = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95";
const clock = () => Date.now();
const keyOf = (t: Term) => t.t.trim().toLowerCase();
const LEVELS = { new: "শুরু হয়নি", learning: "শিখছি", known: "মনে আছে" } as const;
const kept = () => {
  try {
    return allCards(localStorage.getItem(CARDS));
  } catch {
    return {};
  }
};

/** `unit`: the chapter it opens with, by its title. */
export function BookWords({ unit: title }: { unit?: string }) {
  const sheet = useStudySheet();
  const used = useLabUse();
  const words = useMemo(() => sheet?.terms.filter((t) => t.w) ?? [], [sheet]);
  const units = useMemo(() => {
    const m = new Map<number, string>();
    for (const t of words) m.set(sheet!.lessons[t.k].c, sheet!.lessons[t.k].u);
    return [...m];
  }, [sheet, words]);
  const [picked, setUnit] = useState<number | null | undefined>(undefined);
  const unit = picked === undefined ? (units.find(([, u]) => u === title)?.[0] ?? null) : picked;
  const [tab, setTab] = useState<"learn" | "list">("learn");
  const [cards, setCards] = useState(kept);
  const list = useMemo(() => words.filter((t) => unit === null || sheet!.lessons[t.k].c === unit), [words, unit, sheet]);
  const answer = (t: Term, ok: boolean) => {
    // Read again first: the synonym studio may have added cards in another tab.
    const now = { ...kept(), ...cards };
    const next = { ...now, [keyOf(t)]: nextCard(now[keyOf(t)], ok, clock()) };
    setCards(next);
    try {
      localStorage.setItem(CARDS, JSON.stringify(next));
    } catch {}
  };
  const known = list.filter((t) => levelOf(cards[keyOf(t)]) === "known").length;
  return (
    <LabFrame>
      {!sheet ? (
        <p role="status" className="py-10 text-center text-muted-foreground">শব্দগুলো আসছে…</p>
      ) : (
        <div className="flex flex-col gap-4" onClickCapture={used}>
          <div className={chipRow} role="group" aria-label="অধ্যায়">
            <button type="button" aria-pressed={unit === null} onClick={() => setUnit(null)} className={chip(unit === null)}>সব অধ্যায়</button>
            {units.map(([c, name]) => <button key={c} type="button" aria-pressed={unit === c} onClick={() => setUnit(c)} className={chip(unit === c)}>{name}</button>)}
          </div>
          <div>
            <div className="flex justify-between gap-3 text-sm tabular-nums"><span>{bn(list.length)}টি শব্দ</span><span className="text-muted-foreground">মনে আছে {bn(known)}টি</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-go transition-[width]" style={{ width: `${list.length ? (known * 100) / list.length : 0}%` }} /></div>
          </div>
          <div role="tablist" aria-label="শব্দ" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            {([["learn", "দশটি করে শেখো"], ["list", "তালিকা"]] as const).map(([id, name]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-10 rounded-xl text-sm font-semibold transition", tab === id ? "bg-card shadow-soft" : "text-muted-foreground")}>{name}</button>
            ))}
          </div>
          {tab === "learn" ? <Learn key={unit ?? "all"} list={list} cards={cards} answer={answer} /> : <List list={list} cards={cards} where={(t) => sheet.lessons[t.k].title} />}
        </div>
      )}
    </LabFrame>
  );
}

type Cards = ReturnType<typeof kept>;
/** Ten to ask: those whose day has come, the longest waiting first, then new ones in the book's order. */
const deal = (list: Term[], cards: Cards) => {
  const now = clock();
  const back = list.filter((t) => cards[keyOf(t)] && cards[keyOf(t)].due <= now).sort((a, b) => cards[keyOf(a)].due - cards[keyOf(b)].due);
  return [...back, ...list.filter((t) => !cards[keyOf(t)])].slice(0, 10);
};

function Learn({ list, cards, answer }: { list: Term[]; cards: Cards; answer: (t: Term, ok: boolean) => void }) {
  const voice = useListen("en");
  const [hand, setHand] = useState(() => deal(list, cards));
  const [at, setAt] = useState(0);
  const [knew, setKnew] = useState(0);
  const [shown, setShown] = useState(false);
  const [write, setWrite] = useState(false);
  const [typed, setTyped] = useState("");
  const x = hand[at];
  const done = (ok: boolean) => (answer(x, ok), ok && setKnew(knew + 1), setShown(false), setTyped(""), setAt(at + 1));
  if (!x)
    return (
      <div role="status" className="rounded-2xl bg-success-soft px-4 py-6 text-center">
        <p className="text-lg font-bold">{hand.length ? `${bn(knew)}/${bn(hand.length)}টি মনে ছিল` : "আজ এখানে আর কোনো শব্দ বাকি নেই"}</p>
        <p className="mt-1 text-sm">মনে থাকা শব্দ কয়েক দিন পরে ফিরবে, ভুলে যাওয়া শব্দ এখনই।</p>
        {hand.length > 0 && <button type="button" onClick={() => (setHand(deal(list, cards)), setAt(0), setKnew(0))} className={cn(big, "mt-4 w-full max-w-xs bg-go text-white")}>আরও দশটি</button>}
      </div>
    );
  const box = cards[keyOf(x)]?.box ?? 0;
  const spelt = typed.trim().toLowerCase() === keyOf(x);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm tabular-nums">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden><span className="block h-full rounded-full bg-foreground transition-[width]" style={{ width: `${(at * 100) / hand.length}%` }} /></span>
        {bn(at + 1)}/{bn(hand.length)}
        <button type="button" aria-pressed={write} onClick={() => (setWrite(!write), setShown(false), setTyped(""))} className={chip(write)}>বানান লিখে</button>
      </div>
      <div className="rounded-2xl border border-border px-4 py-6 text-center">
        {write && !shown ? (
          <form onSubmit={(e) => (e.preventDefault(), setShown(true))}>
            <p className="text-xl font-bold">{x.d}</p>
            <p className="mt-1 text-sm text-muted-foreground">{x.e}, {bn(x.t.length)} অক্ষর, শুরু <b lang="en">{x.t[0]}</b> দিয়ে</p>
            <input lang="en" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="off" autoComplete="off" spellCheck={false} maxLength={40} aria-label="ইংরেজি শব্দটি লেখো" placeholder="ইংরেজি শব্দটি লেখো" className="mt-4 h-12 w-full max-w-sm rounded-2xl border border-border bg-background px-4 text-center text-[18px] outline-none focus:border-foreground/40" />
            <div className="mt-3 flex justify-center"><button type="submit" className={cn(big, "max-w-sm bg-foreground text-background")}>মেলাও</button></div>
          </form>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{cards[keyOf(x)] ? "আগে দেখেছ" : "নতুন শব্দ"}</p>
            <div className="mt-1 flex items-center justify-center gap-3">
              <b lang="en" className="text-3xl">{x.t}</b>
              {voice.can && <button type="button" onClick={() => voice.speak(x.t)} aria-label={`${x.t} শোনো`} className="grid size-10 place-items-center rounded-full bg-muted"><Volume2 className="size-5" /></button>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{x.e}, {x.w!.say}</p>
            {shown ? (
              <div className="mt-3 text-[15px]">
                {write && typed.trim() && <p className={cn("mb-2 font-semibold", spelt ? "text-success" : "text-danger")}>{spelt ? "বানান ঠিক।" : <>তুমি লিখেছ <span lang="en">{typed.trim()}</span></>}</p>}
                <p className="font-semibold">{x.d}</p>
                {x.w!.syn && <p className="mt-1">একই অর্থ: <b lang="en">{x.w!.syn}</b></p>}
                {x.w!.ant && <p>উল্টো অর্থ: <b lang="en">{x.w!.ant}</b></p>}
                <p lang="en" className="mx-auto mt-3 max-w-md rounded-2xl bg-muted/60 px-3 py-2">{x.w!.eg}</p>
                <div className="mt-5 flex gap-2">
                  <button type="button" onClick={() => done(false)} className={cn(big, "bg-muted")}><RotateCcw className="size-4" /> ভুলে গেছি</button>
                  <button type="button" onClick={() => done(true)} className={cn(big, "bg-go text-white")}><Check className="size-4" /> জানতাম</button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">জানলে {bn(BOX_DAYS[Math.min(box + 1, BOX_DAYS.length - 1)])} দিন পরে আবার আসবে।</p>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm text-muted-foreground">অর্থ মনে মনে বলো, তারপর মেলাও।</p>
                <div className="mt-4 flex"><button type="button" onClick={() => setShown(true)} className={cn(big, "bg-foreground text-background")}>অর্থ দেখো</button></div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function List({ list, cards, where }: { list: Term[]; cards: Cards; where: (t: Term) => string }) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(20);
  const t = q.trim().toLowerCase();
  const rows = t ? list.filter((x) => keyOf(x).includes(t) || x.d.includes(t)) : list;
  return (
    <div className="flex flex-col gap-3">
      <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-muted/40 px-4 focus-within:border-foreground/40">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => (setQ(e.target.value.slice(0, 40)), setShown(20))} placeholder="শব্দ বা বাংলা অর্থ" aria-label="শব্দ খোঁজো" className="w-full bg-transparent text-[16px] outline-none" />
      </label>
      <ul className="divide-y divide-border">
        {rows.slice(0, shown).map((x) => (
          <li key={x.t} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p><b lang="en" className="text-[17px]">{x.t}</b> <span className="text-[13px] text-muted-foreground">{x.e}, {x.w!.say}</span></p>
              <p className="text-[15px]">{x.d}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground" lang="en">{where(x)}</p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", levelOf(cards[keyOf(x)]) === "known" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{LEVELS[levelOf(cards[keyOf(x)])]}</span>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="py-6 text-center text-muted-foreground">এমন শব্দ পাওয়া গেল না।</p>}
      {rows.length > shown && <button type="button" onClick={() => setShown(shown + 20)} className={cn(chip(false), "self-center")}>আরও দেখাও</button>}
    </div>
  );
}
