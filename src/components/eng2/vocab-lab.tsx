"use client";

import { useEffect, useMemo, useState } from "react";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { Check, RotateCcw, Search, Volume2 } from "@/components/icons";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { useListen } from "@/components/quotes/use-listen";
import { BOX_DAYS, dueWords, KIND_NAMES, nextCard, wordOf, WORDS, type Card } from "@/lib/eng2/vocab";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/*
 * The vocabulary lab: a word with its synonyms and antonyms around it, each a step to the next word; read aloud by the
 * device's own voice; and ten words a day that come back after growing gaps (lib/eng2/vocab.ts, kept in this browser).
 */
type S = { mode: "web" | "cards"; w: string };
const KEY = "eng2-vocab";
const EXPERIMENTS: Experiment<S>[] = [
  { title: "শব্দের পাড়া", ask: "**brave** থেকে শুরু করো। একটি synonym-এ চাপ দাও, তারপর তার synonym-এ। কতদূর যাওয়া যায়?", see: "এক শব্দ থেকে আরেক শব্দ মনে পড়ে। **একা একা নয়, দল ধরে শব্দ মুখস্থ করো।**", set: { mode: "web", w: "brave" } },
  { title: "উল্টোর উল্টো", ask: "**calm**-এর antonym-এ গিয়ে দেখো, তারও antonym কি calm?", see: "**violent**-এর উল্টো calm, আবার calm-এর উল্টো violent। এক জোড়া শিখলে দুটি উত্তর জানা হয়।", set: { mode: "web", w: "calm" } },
  { title: "ভুলে যাওয়ার আগে", ask: "দশটি শব্দ রিভিশন দাও। যেটি জানো না, সেটি সৎভাবে বলো।", see: "জানা শব্দ ফেরে ১, ৩, ৭, ১৬ দিন পরে, না-জানাটি আজই। এতে কম সময়ে বেশি মনে থাকে।", set: { mode: "cards" } },
];
const bn = (x: number) => formatNumber(x, "bn");

export function VocabLab(props: Partial<S>) {
  const bench = useBench<S>({ mode: "web", w: "brave", ...props });
  const { s, set } = bench;
  const x = wordOf(s.w) ?? WORDS[0];
  const voice = useListen("en");
  const reading: Reading = [["শব্দ", x.w], ["synonym", x.same.slice(0, 4).join(", ")], ["antonym", x.opposite.slice(0, 4).join(", ") || "—"]];
  const say = (w: string) => voice.can && (
    <button type="button" onClick={() => voice.speak(w)} aria-label={`${w} শোনো`} className="grid size-10 place-items-center rounded-full bg-muted transition active:scale-95"><Volume2 className="size-5" /></button>
  );
  return (
    <Bench lab="vocab" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg title="কী করবে" value={s.mode} options={[["web", "শব্দের জাল"], ["cards", "আজকের রিভিশন"]] as const} onChange={(mode) => set({ mode })} />
        {s.mode === "web" ? <Web w={x.w} go={(w) => set({ w })} say={say} /> : <Cards say={say} open={(w) => set({ mode: "web", w })} />}
      </div>
    </Bench>
  );
}

function Web({ w, go, say }: { w: string; go: (w: string) => void; say: (w: string) => React.ReactNode }) {
  const x = wordOf(w)!;
  const [q, setQ] = useState("");
  const t = q.trim().toLowerCase();
  const found = useMemo(() => (t ? WORDS.filter((y) => y.w.startsWith(t) || y.bn.includes(t)) : WORDS.filter((y) => y.kind === x.kind)).slice(0, 24), [t, x.kind]);
  const group = (name: string, words: string[], cls: string) => (
    <div className={cn("rounded-2xl px-4 py-3", cls)}>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{name}</p>
      {words.length ? (
        <ul className="flex flex-wrap gap-2" lang="en">
          {words.map((y) => (
            <li key={y}>{wordOf(y) ? <button type="button" onClick={() => go(y)} className="rounded-full border border-foreground/25 bg-card px-3 py-1.5 font-semibold underline decoration-dotted underline-offset-4 transition active:scale-95">{y}</button> : <span className="inline-block px-1 py-1.5 font-semibold">{y}</span>}</li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted-foreground">এর সরাসরি উল্টো শব্দ নেই।</p>}
    </div>
  );
  return (
    <>
      <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-muted/40 px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="শব্দ বা বাংলা অর্থ খোঁজো" aria-label="শব্দ খোঁজো" className="w-full bg-transparent text-[16px] outline-none" />
      </label>
      <div className={chipRow} role="group" aria-label="শব্দ">
        {found.length ? found.map((y) => <button key={y.w} type="button" lang="en" aria-pressed={y.w === x.w} onClick={() => go(y.w)} className={chip(y.w === x.w)}>{y.w}</button>) : <p className="text-sm text-muted-foreground">এই শব্দ এখনো ভাণ্ডারে নেই।</p>}
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-foreground px-5 py-4 text-background" aria-live="polite">
        <p><b lang="en" className="block text-2xl leading-tight">{x.w}</b><span className="text-sm text-background/75">{x.bn} · {KIND_NAMES[x.kind]}</span></p>
        <span className="text-foreground">{say(x.w)}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {group("একই অর্থ (synonym)", x.same, "bg-success-soft")}
        {group("উল্টো অর্থ (antonym)", x.opposite, "bg-danger-soft")}
      </div>
    </>
  );
}

function Cards({ say, open }: { say: (w: string) => React.ReactNode; open: (w: string) => void }) {
  const [cards, setCards] = useState<Record<string, Card> | null>(null);
  const [list, setList] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [knew, setKnew] = useState(0);
  const start = (c: Record<string, Card>) => {
    setCards(c);
    setList(dueWords(c, Date.now()));
    setAt(0);
    setShown(false);
    setKnew(0);
  };
  useEffect(() => {
    let had: Record<string, Card> = {};
    try {
      const j = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Card>;
      had = Object.fromEntries(Object.entries(j ?? {}).filter(([w, c]) => wordOf(w) && typeof c?.box === "number" && typeof c?.due === "number"));
    } catch {}
    queueMicrotask(() => start(had));
  }, []);
  if (!cards) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  const learned = Object.values(cards).filter((c) => c.box > 0).length;
  const x = wordOf(list[at] ?? "");
  const answer = (ok: boolean) => {
    const next = { ...cards, [x!.w]: nextCard(cards[x!.w], ok, Date.now()) };
    setCards(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    if (ok) setKnew(knew + 1);
    setShown(false);
    setAt(at + 1);
  };
  const btn = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95";
  return (
    <>
      <p className={label}>{bn(learned)}/{bn(WORDS.length)}টি শব্দ মনে রাখার পথে। হিসাব এই ব্রাউজারেই থাকে।</p>
      {x ? (
        <div className="rounded-2xl border border-border px-4 py-5 text-center">
          <p className="text-sm tabular-nums text-muted-foreground">{bn(at + 1)}/{bn(list.length)}</p>
          <div className="mt-2 flex items-center justify-center gap-3"><b lang="en" className="text-3xl">{x.w}</b>{say(x.w)}</div>
          {shown ? (
            <div className="mt-3 text-[15px]">
              <p className="font-semibold">{x.bn}</p>
              <p className="mt-1.5">synonym: <b lang="en" className="text-success">{x.same.slice(0, 4).join(", ")}</b></p>
              {x.opposite.length > 0 && <p>antonym: <b lang="en" className="text-danger">{x.opposite.slice(0, 4).join(", ")}</b></p>}
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => answer(false)} className={cn(btn, "bg-muted")}><RotateCcw className="size-4" /> ভুলে গেছি</button>
                <button type="button" onClick={() => answer(true)} className={cn(btn, "bg-go text-white")}><Check className="size-4" /> জানতাম</button>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">অর্থ, একটি synonym আর একটি antonym মনে মনে বলো।</p>
              <button type="button" onClick={() => setShown(true)} className={cn(btn, "mt-4 w-full bg-foreground text-background")}>উত্তর দেখো</button>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-success-soft px-4 py-5 text-center" role="status">
          <p className="text-lg font-bold">{list.length ? `আজ ${bn(knew)}/${bn(list.length)} মনে ছিল` : "আজ আর কোনো শব্দ বাকি নেই"}</p>
          <p className="mt-1 text-sm">জানা শব্দ {bn(BOX_DAYS[1])} দিন পরে আবার আসবে।</p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => open("brave")} className={cn(btn, "bg-card")}>শব্দের জাল</button>
            <button type="button" onClick={() => start(cards)} className={cn(btn, "bg-go text-white")}>আরও দশটি</button>
          </div>
        </div>
      )}
    </>
  );
}
