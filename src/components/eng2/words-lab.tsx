"use client";

import { useContext, useMemo, useState } from "react";

import { BenchPlace, Seg } from "@/components/course-kit/bench";
import { ArrowRight, Check, ChevronDown, RotateCcw, Search, Star, Volume2, X } from "@/components/icons";
import { chip, chipRow, LabFrame, useLabUse } from "@/components/ict/labs/shared";
import { useListen } from "@/components/quotes/use-listen";
import { PAPERS, paperName, PREP_ANSWERS, PREP_LIST, WORD_LIST, yearOf, type PrepRow, type WordRow } from "@/lib/eng2/board-words";
import { askWords, hardFrom, judgePrep, prepKey, type Ask } from "@/lib/eng2/word-practice";
import { judgeWord, KIND_NAMES } from "@/lib/eng2/vocab";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/*
 * The two lists of the exam: words with their prepositions (question 2) and synonyms and antonyms (question 11), the ones
 * the boards asked most at the top, each with the papers it came in (lib/eng2/board-words.ts). Search, keep the hard
 * ones apart, and practise by writing. What is kept stays in this browser.
 */
type List = "prep" | "word";
type Which = "all" | "board" | "often" | "hard";
const KEY = "eng2-hard-words";
const bn = (x: number) => formatNumber(x, "bn");
const YEARS = [2024, 2023, 2022, 2019, 2018, 2017];
const PAGE = 20;

const keyOf = (list: List, x: PrepRow | WordRow) => (list === "prep" ? prepKey(x as PrepRow) : `w:${x.w}`);
const papersOf = (x: PrepRow | WordRow) => x.papers.map((p) => (typeof p === "string" ? p : p.id));
const readHard = () => {
  try {
    return hardFrom(localStorage.getItem(KEY));
  } catch {
    return [];
  }
};

export function WordsLab({ list: first = "prep" }: { list?: List }) {
  const own = useContext(BenchPlace);
  const mark = useLabUse();
  const [list, setList] = useState<List>(first);
  const [which, setWhich] = useState<Which>("board");
  const [year, setYear] = useState(0);
  const [az, setAz] = useState(false);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(own ? PAGE : 8);
  const [open, setOpen] = useState("");
  const [hard, setHard] = useState<string[]>(readHard);
  const [asks, setAsks] = useState<Ask[] | null>(null);
  const voice = useListen("en");

  const keep = (next: string[]) => {
    setHard(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const all: (PrepRow | WordRow)[] = list === "prep" ? PREP_LIST : WORD_LIST;
    return all
      .filter((x) => {
        const n = papersOf(x);
        if (t) return `${x.w} ${"p" in x ? x.p : ""}`.includes(t) || x.bn.includes(t);
        if (year && !n.some((id) => yearOf(id) === year)) return false;
        return which === "all" || (which === "board" ? n.length > 0 : which === "often" ? n.length > 1 : hard.includes(keyOf(list, x)));
      })
      .sort((a, b) => (az ? 0 : b.papers.length - a.papers.length) || a.w.localeCompare(b.w));
  }, [list, which, year, az, q, hard]);
  const pick = (f: () => void) => {
    mark();
    f();
    setShown(PAGE);
    setOpen("");
  };
  const counts = PAPERS[list === "prep" ? "prep" : "words"];

  if (asks)
    return (
      <LabFrame>
        <Practice asks={asks} hard={hard} keep={keep} again={() => setAsks(askWords(list, rows, Math.random))} done={() => setAsks(null)} />
      </LabFrame>
    );
  return (
    <LabFrame>
      <div className="flex flex-col gap-4">
        <Seg title="কোন তালিকা" value={list} options={[["prep", "Preposition"], ["word", "Synonym-Antonym"]] as const} onChange={(x) => pick(() => (setList(x), setQ("")))} />
        <p className="text-sm text-muted-foreground">
          ২০১৭ থেকে ২০২৪ পর্যন্ত {bn(counts)}টি বোর্ড প্রশ্নপত্রের {list === "prep" ? "২ নম্বর" : "১১ নম্বর"} প্রশ্ন মিলিয়ে গোনা। যেটি বেশি এসেছে, সেটি আগে।
        </p>
        {list === "prep" && own && <TopAnswers />}
        <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-muted/40 px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input value={q} onChange={(e) => pick(() => setQ(e.target.value.slice(0, 40)))} placeholder="শব্দ বা বাংলা অর্থ খোঁজো" aria-label="শব্দ খোঁজো" className="w-full bg-transparent text-[16px] outline-none" />
          {q && <button type="button" onClick={() => pick(() => setQ(""))} aria-label="মুছে ফেলো" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full"><X className="size-4" /></button>}
        </label>
        {!q && (
          <div className="flex flex-col gap-2">
            <div className={chipRow} role="group" aria-label="কোনগুলো">
              {([["board", "বোর্ডে এসেছে"], ["often", "একাধিকবার"], ["hard", `কঠিন${hard.length ? ` ${bn(hard.filter((k) => k.startsWith(list === "prep" ? "p:" : "w:")).length)}` : ""}`], ["all", "সব"]] as [Which, string][]).map(([id, name]) => (
                <button key={id} type="button" aria-pressed={which === id} onClick={() => pick(() => (setWhich(id), id === "all" || id === "hard" ? setYear(0) : undefined))} className={chip(which === id)}>{name}</button>
              ))}
            </div>
            {which !== "hard" && which !== "all" && (
              <div className={chipRow} role="group" aria-label="সাল">
                {[0, ...YEARS].map((y) => (
                  <button key={y} type="button" aria-pressed={year === y} onClick={() => pick(() => setYear(y))} className={chip(year === y)}>{y ? bn(y).replace(/,/g, "") : "সব সাল"}</button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold" role="status">{bn(rows.length)}টি {list === "prep" ? "জোড়া" : "শব্দ"}</p>
          <div className="flex gap-2">
            <button type="button" aria-pressed={az} onClick={() => pick(() => setAz(!az))} className={chip(az)} lang="en">A–Z</button>
            {rows.length > 0 && <button type="button" onClick={() => (mark(), setAsks(askWords(list, rows, Math.random)))} className="rounded-full bg-go px-4 py-1.5 text-sm font-semibold text-white transition active:scale-95">অনুশীলন করো</button>}
          </div>
        </div>
        {rows.length > 0 ? (
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {rows.slice(0, shown).map((x) => {
              const k = keyOf(list, x);
              return <Row key={k} x={x} on={open === k} toggle={() => (mark(), setOpen(open === k ? "" : k))} hard={hard.includes(k)} star={() => keep(hard.includes(k) ? hard.filter((y) => y !== k) : [...hard, k])} say={voice.can ? voice.speak : undefined} />;
            })}
          </ul>
        ) : (
          <p className="rounded-2xl bg-muted/50 px-4 py-6 text-center text-[15px]">{q ? "শব্দটি তালিকায় নেই, তাই আন্দাজ করছি না। অভিধানে দেখে নাও।" : which === "hard" ? "যে শব্দ মনে থাকে না, তার পাশের তারায় চাপ দাও। সেগুলো এখানে জমবে।" : "এই বাছাইয়ে কোনো শব্দ নেই।"}</p>
        )}
        {rows.length > shown && <button type="button" onClick={() => setShown(shown + PAGE * 2)} className="h-11 rounded-full bg-muted font-semibold transition active:scale-[.98]">আরও দেখো ({bn(rows.length - shown)})</button>}
      </div>
    </LabFrame>
  );
}

/** Which prepositions were the answers, most first: what to try when nothing else helps. */
function TopAnswers() {
  const top = PREP_ANSWERS.slice(0, 8);
  const all = PREP_ANSWERS.reduce((s, x) => s + x[1], 0);
  return (
    <details className="group rounded-2xl border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">কোন preposition কতবার উত্তর ছিল <ChevronDown className="size-4 transition group-open:rotate-180" /></summary>
      <ul className="flex flex-col gap-1.5 px-4 pb-4 text-sm">
        {top.map(([p, n]) => (
          <li key={p} className="flex items-center gap-3">
            <b lang="en" className="w-12">{p}</b>
            <span className="h-2.5 flex-1" aria-hidden><span className="block h-full rounded-r bg-foreground/70" style={{ width: `${(n / top[0][1]) * 100}%` }} /></span>
            <span className="w-20 text-right tabular-nums">{bn(n)} বার</span>
          </li>
        ))}
      </ul>
      <p className="px-4 pb-4 text-sm text-muted-foreground">মোট {bn(all)}টি ফাঁকের মধ্যে। of, in, to, for মিলে অর্ধেকের বেশি। তবু আন্দাজ নয়, শব্দের জোড়া দেখেই লেখো।</p>
    </details>
  );
}

function Row({ x, on, toggle, hard, star, say }: { x: PrepRow | WordRow; on: boolean; toggle: () => void; hard: boolean; star: () => void; say?: (t: string) => void }) {
  const ids = papersOf(x);
  const prep = "p" in x ? x : null;
  const word = prep ? null : (x as WordRow);
  return (
    <li>
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={toggle} aria-expanded={on} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left">
          <span className="min-w-0 flex-1">
            <b lang="en" className="block text-[17px] leading-snug">{prep ? <PrepWords x={prep} /> : x.w}</b>
            <span className="block text-sm text-muted-foreground">{x.bn}</span>
          </span>
          {ids.length > 0 && <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums">{bn(ids.length)} বার</span>}
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", on && "rotate-180")} />
        </button>
        <button type="button" onClick={star} aria-pressed={hard} aria-label={`${x.w}: কঠিন`} title="কঠিন" className="grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90"><Star className={cn("size-5", hard ? "fill-warning text-warning" : "text-muted-foreground")} /></button>
      </div>
      {on && (
        <div className="flex flex-col gap-2 px-4 pb-4 text-[15px]">
          {prep && <p lang="en">{prep.eg}</p>}
          {word && (
            <>
              <p>synonym: <b lang="en" className="text-success">{word.same.join(", ")}</b></p>
              {word.opposite.length > 0 && <p>antonym: <b lang="en" className="text-danger">{word.opposite.join(", ")}</b></p>}
              <p className="text-sm text-muted-foreground" lang="en">{KIND_NAMES[word.kind]}</p>
            </>
          )}
          {ids.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="কোন বোর্ডে">
              {x.papers.map((p) => {
                const id = typeof p === "string" ? p : p.id;
                return <li key={id} className="rounded-full border border-border px-2.5 py-1 text-xs">{paperName(id)}{typeof p === "string" ? "" : p.side === "same" ? " · synonym" : " · antonym"}</li>;
              })}
            </ul>
          )}
          {say && <button type="button" onClick={() => say(prep ? prep.eg : x.w)} className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-muted px-4 text-sm font-semibold"><Volume2 className="size-4" /> শোনো</button>}
        </div>
      )}
    </li>
  );
}

/** A pair with its preposition marked: after the word, or inside a set phrase. */
function PrepWords({ x }: { x: PrepRow }) {
  if (x.k !== "s") return <>{x.w} <span className="text-success">{x.p}</span></>;
  const at = ` ${x.w} `.indexOf(` ${x.p} `);
  return <>{x.w.slice(0, at)}<span className="text-success">{x.p}</span>{x.w.slice(at + x.p.length)}</>;
}

function Practice({ asks, hard, keep, again, done }: { asks: Ask[]; hard: string[]; keep: (x: string[]) => void; again: () => void; done: () => void }) {
  const [at, setAt] = useState(0);
  const [text, setText] = useState("");
  const [told, setTold] = useState<null | "ok" | "no" | "unsure">(null);
  const [right, setRight] = useState(0);
  const [from, setFrom] = useState(asks);
  if (from !== asks) {
    setFrom(asks);
    setAt(0);
    setText("");
    setTold(null);
    setRight(0);
  }
  const a = asks[at];
  const btn = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95";
  if (!a)
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
        <p className="text-2xl font-bold tabular-nums">{bn(right)}/{bn(asks.length)}</p>
        <p className="text-[15px] text-muted-foreground">{right === asks.length ? "সবগুলো ঠিক হয়েছে।" : "যেগুলো ভুল হয়েছে, সেগুলো \"কঠিন\" তালিকায় রাখা হলো।"}</p>
        <div className="flex w-full max-w-sm gap-2">
          <button type="button" onClick={done} className={cn(btn, "bg-muted")}>তালিকা</button>
          <button type="button" onClick={again} className={cn(btn, "bg-go text-white")}><RotateCcw className="size-4" /> আরও দশটি</button>
        </div>
      </div>
    );
  const check = () => {
    if (!text.trim()) return;
    const r = a.kind === "prep" ? judgePrep(a.right, text) : judgeWord(a.ask, text);
    setTold(r);
    if (r === "ok") setRight(right + 1);
    else if (r === "no" && !hard.includes(a.key)) keep([...hard, a.key]);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!told) return check();
        setTold(null);
        setText("");
        setAt(at + 1);
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold tabular-nums">{bn(at + 1)}/{bn(asks.length)}</p>
        <button type="button" onClick={done} className="grid size-10 place-items-center rounded-full bg-muted" aria-label="অনুশীলন বন্ধ করো"><X className="size-4" /></button>
      </div>
      <div className="rounded-2xl border border-border px-4 py-5 text-center">
        {a.kind === "prep" ? <p lang="en" className="text-lg leading-relaxed">{a.text}</p> : <p><b lang="en" className="block text-2xl">{a.word}</b><span className="text-[15px]">এর {a.side === "same" ? "synonym" : "antonym"} লেখো</span></p>}
        <p className="mt-1 text-sm text-muted-foreground">{a.bn}</p>
      </div>
      <label>
        <span className="sr-only">তোমার উত্তর</span>
        <input key={at} autoFocus value={text} readOnly={!!told} onChange={(e) => setText(e.target.value.slice(0, 40))} placeholder={a.kind === "prep" ? "preposition লেখো" : "ইংরেজিতে লেখো"} lang="en" spellCheck={false} autoCapitalize="none" autoComplete="off" className="h-12 w-full rounded-2xl border border-border bg-card px-4 text-[17px] outline-none focus:border-foreground/40" />
      </label>
      {told && (
        <div role="status" className={cn("rounded-2xl px-4 py-3 text-[15px]", told === "ok" ? "bg-success-soft" : told === "no" ? "bg-danger-soft" : "bg-warning-soft")}>
          <p className="flex items-center gap-2 font-semibold">{told === "ok" ? <><Check className="size-4" /> ঠিক</> : told === "no" ? "হয়নি" : "এই শব্দটি আমাদের তালিকায় নেই, তাই ঠিক না ভুল বলছি না। নিচেরগুলো নিশ্চিত ঠিক।"}</p>
          <p>উত্তর: <b lang="en">{a.right.join(" / ")}</b></p>
        </div>
      )}
      <button type="submit" disabled={!told && !text.trim()} className={cn(btn, "flex-none bg-foreground text-background disabled:opacity-40")}>{told ? <>পরেরটি <ArrowRight className="size-4" /></> : "মিলিয়ে দেখো"}</button>
      {!told && <button type="button" onClick={() => (setTold("no"), hard.includes(a.key) || keep([...hard, a.key]))} className="self-center px-4 py-1 text-sm font-semibold text-muted-foreground">জানি না, উত্তর দেখাও</button>}
    </form>
  );
}
