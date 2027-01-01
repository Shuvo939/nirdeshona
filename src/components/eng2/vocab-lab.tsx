"use client";

import { useContext, useMemo, useState, type ReactNode } from "react";

import { BenchPlace } from "@/components/course-kit/bench";
import { ArrowLeft, ArrowRight, Check, ChevronRight, RotateCcw, Search, Star, Volume2, X } from "@/components/icons";
import { chip, chipRow, LabFrame, useLabUse } from "@/components/ict/labs/shared";
import { useListen } from "@/components/quotes/use-listen";
import { PAPERS, paperName, WORD_LIST, type WordRow } from "@/lib/eng2/board-words";
import { MODEL_WORDS } from "@/lib/eng2/model-words";
import { BOX_DAYS, dueWords, KIND_NAMES, nextCard } from "@/lib/eng2/vocab";
import { allCards, cardsFrom, hardFrom, inSource, levelOf, runsFrom, timesAsked, weight, wordKey, type Level, type Source } from "@/lib/eng2/word-practice";
import { cn } from "@/lib/utils";

import { bigBtn, bn, SOURCE_NAMES, type Mine } from "./word-kit";
import { WordTest } from "./word-test";

/*
 * The synonym and antonym studio (question 11). One store of words (lib/eng2/vocab.ts) with how often the boards, the
 * colleges and the model papers asked each; four places: the words, a test (a board's own question, or one the learner
 * sets), ten words a day that come back after growing gaps, and how far one has come. All of it stays in this browser.
 */
type Say = ((w: string) => void) | undefined;
type Tab = "words" | "test" | "today" | "me";

const HARD = "eng2-hard-words";
const CARDS = "eng2-vocab";
const RUNS = "eng2-word-runs";
const PAGE = 20;
const TABS: [Tab, string][] = [["words", "শব্দ"], ["test", "পরীক্ষা"], ["today", "রিভিশন"], ["me", "অগ্রগতি"]];
const KINDS: [string, string][] = [["", "সব ধরন"], ["a", "Adjective"], ["v", "Verb"], ["n", "Noun"], ["d", "Adverb"]];
const LEVELS: Record<Level, string> = { new: "শুরু হয়নি", learning: "শিখছি", known: "মনে আছে" };

const clock = () => Date.now();
const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const put = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
/** The most asked first: what to learn before anything else. */
const BEST = [...WORD_LIST].sort((a, b) => weight(b) - weight(a) || a.w.localeCompare(b.w));
const ROW = new Map(WORD_LIST.map((x) => [x.w, x]));
const inKind = (x: WordRow, k: string) => !k || x.kind === k || (k === "a" && x.kind === "p");

function useMine(): Mine {
  const [hard, setHard] = useState(() => hardFrom(get(HARD)));
  const [cards, setCards] = useState(() => cardsFrom(get(CARDS)));
  const [runs, setRuns] = useState(() => runsFrom(get(RUNS)));
  return {
    hard: useMemo(() => new Set(hard), [hard]),
    cards,
    runs,
    star: (w) => {
      const k = wordKey(w);
      const next = hard.includes(k) ? hard.filter((x) => x !== k) : [...hard, k];
      setHard(next);
      put(HARD, next);
    },
    learn: (got, run) => {
      const now = clock();
      const next = { ...cards };
      for (const g of got) next[g.w] = nextCard(next[g.w], g.ok, now);
      setCards(next);
      // The books' own words are kept in the same store.
      put(CARDS, { ...allCards(get(CARDS)), ...next });
      const missed = got.filter((g) => !g.ok).map((g) => wordKey(g.w)).filter((k) => !hard.includes(k));
      if (missed.length) {
        setHard([...hard, ...missed]);
        put(HARD, [...hard, ...missed]);
      }
      if (run) {
        const all = [...runs, { ...run, at: now }].slice(-20);
        setRuns(all);
        put(RUNS, all);
      }
    },
  };
}

export function VocabLab() {
  const own = useContext(BenchPlace);
  const used = useLabUse();
  const mine = useMine();
  const voice = useListen("en");
  const say = voice.can ? voice.speak : undefined;
  const [tab, setTab] = useState<Tab>("words");
  const [trail, setTrail] = useState<string[]>([]);
  const show = (w: string) => (used(), setTab("words"), setTrail((t) => [...t.slice(-20), w]));
  const word = ROW.get(trail.at(-1) ?? "");
  return (
    <LabFrame>
      <div className="flex flex-col gap-4" onClickCapture={used}>
        <div role="tablist" aria-label="Synonym-Antonym" className="grid grid-cols-4 gap-1 rounded-2xl bg-muted p-1">
          {TABS.map(([id, name]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => (setTab(id), setTrail([]))} className={cn("h-10 min-w-0 truncate rounded-xl px-1 text-sm font-semibold transition", tab === id ? "bg-card text-foreground shadow-sm dark:bg-white/15" : "text-muted-foreground")}>{name}</button>
          ))}
        </div>
        {/* The list keeps its search and place while one word is open. */}
        <div hidden={tab !== "words" || !!word}><Words mine={mine} open={show} few={!own} /></div>
        {tab === "words" && word && <One key={word.w} x={word} mine={mine} say={say} go={show} back={() => setTrail(trail.slice(0, -1))} />}
        {tab === "test" && <WordTest mine={mine} open={show} />}
        {tab === "today" && <Today mine={mine} say={say} open={show} />}
        {tab === "me" && <Me mine={mine} open={show} test={() => setTab("test")} today={() => setTab("today")} />}
      </div>
    </LabFrame>
  );
}

function Words({ mine, open, few }: { mine: Mine; open: (w: string) => void; few: boolean }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState<Source>("all");
  const [kind, setKind] = useState("");
  const [az, setAz] = useState(false);
  const [shown, setShown] = useState(few ? 8 : PAGE);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = (az ? WORD_LIST.toSorted((a, b) => a.w.localeCompare(b.w)) : BEST).filter((x) => (t ? x.w.includes(t) || x.bn.includes(t) || x.same.some((y) => y.startsWith(t)) || x.opposite.some((y) => y.startsWith(t)) : inSource(x, from, mine.hard, mine.cards) && inKind(x, kind)));
    return t ? list.sort((a, b) => Number(b.w.startsWith(t)) - Number(a.w.startsWith(t))) : list;
  }, [q, from, kind, az, mine.hard, mine.cards]);
  const pick = (f: () => void) => (f(), setShown(PAGE));
  return (
    <div className="flex flex-col gap-3">
      <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-muted/40 px-4 focus-within:border-foreground/40">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => pick(() => setQ(e.target.value.slice(0, 40)))} placeholder="শব্দ, synonym বা বাংলা অর্থ" aria-label="শব্দ খোঁজো" className="w-full bg-transparent text-[16px] outline-none" />
        {q && <button type="button" onClick={() => pick(() => setQ(""))} aria-label="মুছে ফেলো" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full"><X className="size-4" /></button>}
      </label>
      {!q && (
        <>
          <div className={chipRow} role="group" aria-label="কোন শব্দ">
            {SOURCE_NAMES.map(([id, name]) => <button key={id} type="button" aria-pressed={from === id} onClick={() => pick(() => setFrom(id))} className={chip(from === id)}>{name}</button>)}
          </div>
          <div className={chipRow} role="group" aria-label="Part of speech">
            {KINDS.map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => pick(() => setKind(id))} className={chip(kind === id)}>{name}</button>)}
          </div>
        </>
      )}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold" role="status">{bn(rows.length)}টি শব্দ</p>
        <button type="button" aria-pressed={az} onClick={() => pick(() => setAz(!az))} className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold transition active:scale-95">{az ? "A–Z সাজানো" : "বেশি আসা আগে"}</button>
      </div>
      {rows.length ? (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {rows.slice(0, shown).map((x) => {
            const n = timesAsked(x);
            const hard = mine.hard.has(wordKey(x.w));
            return (
              <li key={x.w} className="flex items-center gap-1 pr-2">
                <button type="button" onClick={() => open(x.w)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left">
                  <Dot level={levelOf(mine.cards[x.w])} />
                  <span className="min-w-0 flex-1">
                    <b lang="en" className="block text-[17px] leading-snug">{x.w}</b>
                    <span className="block truncate text-sm text-muted-foreground">{x.bn}</span>
                  </span>
                  {n.all > 0 && <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums">{bn(n.all)} বার</span>}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
                <StarBtn w={x.w} on={hard} press={() => mine.star(x.w)} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl bg-muted/50 px-4 py-6 text-center text-[15px]">{q ? "শব্দটি তালিকায় নেই, তাই আন্দাজ করছি না। অভিধানে দেখে নাও।" : from === "hard" ? "যে শব্দ মনে থাকে না, তার তারায় চাপ দাও। পরীক্ষায় ভুল হলেও এখানে জমবে।" : "এই বাছাইয়ে কোনো শব্দ নেই।"}</p>
      )}
      {rows.length > shown && <button type="button" onClick={() => setShown(shown + PAGE * 2)} className="h-11 rounded-full bg-muted font-semibold transition active:scale-[.98]">আরও দেখো ({bn(rows.length - shown)})</button>}
    </div>
  );
}

const TONE: Record<Level, string> = { new: "border-2 border-border", learning: "bg-warning", known: "bg-success" };
const Dot = ({ level }: { level: Level }) => <span role="img" aria-label={LEVELS[level]} title={LEVELS[level]} className={cn("size-2.5 shrink-0 rounded-full", TONE[level])} />;
const StarBtn = ({ w, on, press }: { w: string; on: boolean; press: () => void }) => (
  <button type="button" onClick={press} aria-pressed={on} aria-label={`${w}: কঠিন`} title="কঠিন" className="grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90"><Star className={cn("size-5", on ? "fill-warning text-warning" : "text-muted-foreground")} /></button>
);

/** One word: what it means, its two lists (each word a step to the next), and where it was asked. */
function One({ x, mine, say, go, back }: { x: WordRow; mine: Mine; say: Say; go: (w: string) => void; back: () => void }) {
  const n = timesAsked(x);
  const group = (name: string, words: string[], cls: string): ReactNode => (
    <div className={cn("rounded-2xl px-4 py-3", cls)}>
      <p className="mb-2 text-sm font-semibold">{name}</p>
      {words.length ? (
        <ul className="flex flex-wrap gap-2" lang="en">
          {words.map((y) => <li key={y}>{ROW.has(y) ? <button type="button" onClick={() => go(y)} className="rounded-full border border-foreground/25 bg-card px-3 py-1.5 font-semibold transition active:scale-95">{y}</button> : <span className="inline-block px-1 py-1.5 font-semibold">{y}</span>}</li>)}
        </ul>
      ) : <p className="text-sm">এর সরাসরি উল্টো শব্দ নেই।</p>}
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={back} className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-muted px-4 text-sm font-semibold"><ArrowLeft className="size-4" /> ফিরে যাও</button>
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-4" aria-live="polite">
        <div className="min-w-0">
          <b lang="en" className="block text-2xl leading-tight">{x.w}</b>
          <p className="text-[15px]">{x.bn}</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><span lang="en">{KIND_NAMES[x.kind]}</span><Dot level={levelOf(mine.cards[x.w])} />{LEVELS[levelOf(mine.cards[x.w])]}</p>
        </div>
        <div className="flex shrink-0 items-center">
          {say && <button type="button" onClick={() => say(x.w)} aria-label={`${x.w} শোনো`} className="grid size-10 place-items-center rounded-full bg-muted transition active:scale-95"><Volume2 className="size-5" /></button>}
          <StarBtn w={x.w} on={mine.hard.has(wordKey(x.w))} press={() => mine.star(x.w)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {group("Synonym", x.same, "bg-success-soft")}
        {group("Antonym", x.opposite, "bg-danger-soft")}
      </div>
      {n.all > 0 && (
        <div className="rounded-2xl border border-border px-4 py-3 text-sm">
          <p className="font-semibold">প্রশ্নে এসেছে {bn(n.all)} বার: synonym {bn(n.same)}, antonym {bn(n.opposite)}</p>
          {n.models > 0 && <p className="mt-1 text-muted-foreground">কলেজ ও মডেল প্রশ্নে {bn(n.models)} বার।</p>}
          {x.papers.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="কোন বোর্ডে">
              {x.papers.map((p) => <li key={p.id} className="rounded-full bg-muted px-2.5 py-1 text-xs">{paperName(p.id)} · {p.side === "same" ? "synonym" : "antonym"}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Ten cards: the words whose day has come, then the most asked of those not met yet. */
function Today({ mine, say, open }: { mine: Mine; say: Say; open: (w: string) => void }) {
  const deal = () => dueWords(mine.cards, clock(), 10, BEST);
  const [list, setList] = useState(deal);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [knew, setKnew] = useState(0);
  const x = ROW.get(list[at] ?? "");
  const answer = (ok: boolean) => {
    mine.learn([{ w: x!.w, ok }]);
    if (ok) setKnew(knew + 1);
    setShown(false);
    setAt(at + 1);
  };
  if (!x)
    return (
      <div className="rounded-2xl bg-success-soft px-4 py-6 text-center" role="status">
        <p className="text-lg font-bold">{bn(knew)}/{bn(list.length)}টি মনে ছিল</p>
        <p className="mt-1 text-sm">মনে থাকা শব্দ কয়েক দিন পরে ফিরবে, ভুলে যাওয়া শব্দ এখনই।</p>
        <button type="button" onClick={() => (setList(deal()), setAt(0), setKnew(0))} className={cn(bigBtn, "mt-4 w-full max-w-xs bg-go text-white")}>আরও দশটি</button>
      </div>
    );
  const box = mine.cards[x.w]?.box ?? 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm tabular-nums">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden><span className="block h-full rounded-full bg-go transition-[width]" style={{ width: `${(at / list.length) * 100}%` }} /></span>
        {bn(at + 1)}/{bn(list.length)}
      </div>
      <div className="rounded-2xl border border-border px-4 py-6 text-center">
        <p className="text-sm text-muted-foreground">{mine.cards[x.w] ? "আগে দেখেছ" : "নতুন শব্দ"}</p>
        <div className="mt-1 flex items-center justify-center gap-3">
          <b lang="en" className="text-3xl">{x.w}</b>
          {say && <button type="button" onClick={() => say(x.w)} aria-label={`${x.w} শোনো`} className="grid size-10 place-items-center rounded-full bg-muted"><Volume2 className="size-5" /></button>}
        </div>
        {shown ? (
          <div className="mt-3 text-[15px]">
            <p className="font-semibold">{x.bn}</p>
            <p className="mt-1.5">synonym: <b lang="en" className="text-success">{x.same.slice(0, 4).join(", ")}</b></p>
            {x.opposite.length > 0 && <p>antonym: <b lang="en" className="text-danger">{x.opposite.slice(0, 4).join(", ")}</b></p>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => answer(false)} className={cn(bigBtn, "bg-muted")}><RotateCcw className="size-4" /> ভুলে গেছি</button>
              <button type="button" onClick={() => answer(true)} className={cn(bigBtn, "bg-go text-white")}><Check className="size-4" /> জানতাম</button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">জানলে {bn(BOX_DAYS[Math.min(box + 1, BOX_DAYS.length - 1)])} দিন পরে আবার আসবে।</p>
            <button type="button" onClick={() => open(x.w)} className="mt-2 px-3 py-1 text-sm font-semibold underline underline-offset-4">পুরো শব্দটি দেখো</button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">অর্থ, একটি synonym আর একটি antonym মনে মনে বলো।</p>
            <button type="button" onClick={() => setShown(true)} className={cn(bigBtn, "mt-5 w-full bg-foreground text-background")}>উত্তর দেখো</button>
          </>
        )}
      </div>
    </div>
  );
}

function Me({ mine, open, test, today }: { mine: Mine; open: (w: string) => void; test: () => void; today: () => void }) {
  const [now] = useState(clock);
  const due = Object.values(mine.cards).filter((c) => c.due <= now).length;
  const parts: [string, WordRow[]][] = [["বোর্ডে আসা শব্দ", WORD_LIST.filter((x) => x.papers.length)], ["কলেজ ও মডেল প্রশ্নের শব্দ", WORD_LIST.filter((x) => MODELS.has(x.w))], ["সব শব্দ", WORD_LIST]];
  const hard = [...mine.hard].filter((k) => k.startsWith("w:")).map((k) => k.slice(2)).filter((w) => ROW.has(w));
  const runs = mine.runs.slice(-5).reverse();
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4" aria-label="কতটুকু শেখা হলো">
        {parts.map(([name, rows]) => {
          const known = rows.filter((x) => levelOf(mine.cards[x.w]) === "known").length;
          const learning = rows.filter((x) => levelOf(mine.cards[x.w]) === "learning").length;
          return (
            <div key={name}>
              <p className="flex items-baseline justify-between gap-3 text-[15px]"><b>{name}</b><span className="text-sm tabular-nums text-muted-foreground">{bn(known + learning)}/{bn(rows.length)}</span></p>
              <div className="mt-1.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`মনে আছে ${bn(known)}, শিখছি ${bn(learning)}, বাকি ${bn(rows.length - known - learning)}`}>
                {known > 0 && <span className="bg-success" style={{ width: `${(known / rows.length) * 100}%` }} />}
                {learning > 0 && <span className="bg-warning" style={{ width: `${(learning / rows.length) * 100}%` }} />}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">মনে আছে {bn(known)} · শিখছি {bn(learning)}</p>
            </div>
          );
        })}
      </section>
      <div className="flex gap-2">
        <button type="button" onClick={today} className={cn(bigBtn, "bg-muted")}>{due ? `রিভিশন: ${bn(due)}টি` : "রিভিশন"}</button>
        <button type="button" onClick={test} className={cn(bigBtn, "bg-go text-white")}>পরীক্ষা দাও <ArrowRight className="size-4" /></button>
      </div>
      {runs.length > 0 && (
        <section>
          <h4 className="font-bold">শেষ পরীক্ষাগুলো</h4>
          <ul className="mt-2 divide-y divide-border rounded-2xl border border-border text-[15px]">
            {runs.map((r) => <li key={r.at} className="flex items-center justify-between px-4 py-2.5"><span className="text-muted-foreground">{bn(r.of)}টি শব্দ</span><b className="tabular-nums">{bn(r.right / 2)}/{bn(r.of / 2)} নম্বর</b></li>)}
          </ul>
        </section>
      )}
      {hard.length > 0 && (
        <section>
          <h4 className="font-bold">আমার কঠিন শব্দ</h4>
          <ul className="mt-2 flex flex-wrap gap-2" lang="en">{hard.slice(-24).reverse().map((w) => <li key={w}><button type="button" onClick={() => open(w)} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold transition active:scale-95">{w}</button></li>)}</ul>
        </section>
      )}
      <p className="text-sm text-muted-foreground">হিসাবটি ২০১৭ থেকে ২০২৪ সালের {bn(PAPERS.words)}টি বোর্ড প্রশ্ন আর কলেজ ও মডেল প্রশ্নপত্র মিলিয়ে। তোমার অগ্রগতি এই ব্রাউজারেই থাকে।</p>
    </div>
  );
}
const MODELS = new Set(MODEL_WORDS);
