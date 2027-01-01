"use client";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "@/components/ict/labs/shared";
import { Check } from "@/components/icons";
import { soundOf } from "@/lib/eng2/articles";
import { cn } from "@/lib/utils";

/*
 * The article lab: any word put to the ear (a or an), and ready sentences where the four questions are asked
 * one by one. Worked out by rules in the browser, never by AI.
 */
const ASK = ["বাঁধা phrase বা নাম?", "শ্রোতা জানে কোনটি?", "একটি, আর গোনা যায়?", "সাধারণ কথা, plural বা গোনা যায় না?"] as const;
type Item = { s: string; a: "a" | "an" | "the" | "×"; /** The question that decides it. */ at: 0 | 1 | 2 | 3; why: string };
const ITEMS: Item[] = [
  { s: "My brother has bought ___ umbrella.", a: "an", at: 2, why: "নতুন একটি ছাতা, শ্রোতা আগে শোনেনি। umbrella স্বরধ্বনি দিয়ে শুরু, তাই an।" },
  { s: "Where did you keep ___ umbrella I gave you?", a: "the", at: 1, why: "I gave you বলে দেয় ঠিক কোন ছাতা, তাই the।" },
  { s: "___ honesty is the best policy.", a: "×", at: 3, why: "honesty গোনা যায় না, আর সততা নিয়ে সাধারণ কথা। তাই কিছু বসে না।" },
  { s: "I was moved by ___ honesty of the rickshaw puller.", a: "the", at: 1, why: "of the rickshaw puller বলে দেয় কার সততা, তাই the।" },
  { s: "They reached ___ Cox's Bazar at noon.", a: "×", at: 0, why: "শহর বা জেলার নামের আগে article বসে না।" },
  { s: "___ Meghna meets the sea near Bhola.", a: "the", at: 0, why: "নদীর নামের আগে the বসে।" },
  { s: "She goes to ___ school by bus.", a: "×", at: 0, why: "পড়তে যাওয়া মানে স্কুলের আসল কাজ, তাই article নেই।" },
  { s: "Her father went to ___ school to meet the head teacher.", a: "the", at: 1, why: "পড়তে নয়, দেখা করতে গেছেন। মেয়ের সেই স্কুল, তাই the।" },
  { s: "He earns five hundred taka ___ day.", a: "a", at: 2, why: "a day মানে প্রতিদিন। দর বা হার বোঝাতে a / an।" },
  { s: "Look at ___ moon!", a: "the", at: 1, why: "চাঁদ একটিই, সবাই জানে কোনটি, তাই the।" },
  { s: "We should help ___ poor.", a: "the", at: 1, why: "the poor মানে সব গরিব মানুষ। শুধু poor লিখলে noun থাকে না।" },
  { s: "Rafi was in ___ hurry this morning.", a: "a", at: 0, why: "in a hurry একটি বাঁধা phrase।" },
];
const KIND = { bank: ["umbrella", "university", "hour", "house", "one-eyed man", "SMS", "European", "honest man"] };

type S = { mode: "sound" | "why"; word: string; n: number; pick: "" | "a" | "an" | "the" | "×" };
const START: S = { mode: "sound", word: "university", n: 0, pick: "" };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "একই u, দুই article", ask: "**umbrella** আর **university** পরপর লিখে দেখো। দুটিই u দিয়ে শুরু, তবু আলাদা কেন?", see: "umbrella মুখে \"আ\" দিয়ে শুরু, university \"ইউ\" দিয়ে। article বানান দেখে নয়, **ধ্বনি** শুনে বসে।", set: { mode: "sound", word: "umbrella" } },
  { title: "মাঝের শব্দটি", ask: "**man** লেখো, তারপর **honest man**। article বদলাল কেন?", see: "article-এর ঠিক পরের শব্দটিই আসল। *a man*, কিন্তু *an honest man*।", set: { mode: "sound", word: "man" } },
  { title: "একই শব্দ, দুই sentence", ask: "Sentence ১ আর ২-এ দুটিতেই umbrella। আগে নিজে বেছে নাও, তারপর কারণ মেলাও।", see: "প্রথমটিতে নতুন একটি ছাতা: **an**। দ্বিতীয়টিতে *I gave you* চিনিয়ে দেয়: **the**।", set: { mode: "why", n: 0, pick: "" } },
];

export function ArticleLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const r = soundOf(s.word);
  const it = ITEMS[s.n] ?? ITEMS[0];
  const reading: Reading = s.mode === "sound" ? [["শব্দ", s.word || "নেই"], ["Article", r?.art ?? "নেই"]] : [["Sentence", it.s.replace("___", s.pick || "___")], ["ঠিক", s.pick ? (s.pick === it.a ? "হ্যাঁ" : "না") : "বাছা হয়নি"]];
  return (
    <Bench lab="article" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => set({ mode })} options={[["sound", "a না an"], ["why", "কোন article, কেন"]] as const} />
        {s.mode === "sound" ? (
          <>
            <div>
              <label className="block">
                <span className={label}>article-এর পরে যা আছে, ইংরেজিতে লেখো</span>
                <input value={s.word} onChange={(e) => set({ word: e.target.value.replace(/[^a-zA-Z0-9' -]/g, "").slice(0, 30) })} className={field} spellCheck={false} autoCapitalize="none" autoComplete="off" />
              </label>
              <div className={cn(chipRow, "mt-1.5")}>
                {KIND.bank.map((x) => (
                  <button key={x} type="button" onClick={() => set({ word: x })} aria-pressed={x === s.word} className={chip(x === s.word)}>{x}</button>
                ))}
              </div>
            </div>
            {r ? (
              <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
                <p className="text-lg font-bold leading-snug" lang="en">{r.art} {s.word.trim().replace(/^(a|an|the)\s+/i, "")}</p>
                <p className="mt-1 text-sm text-background/75">{r.why}</p>
              </div>
            ) : (
              <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">একটি ইংরেজি শব্দ লেখো, যেমন hour।</p>
            )}
            {r && !r.sure && <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">capital সংক্ষেপ কখনো অক্ষর ধরে, কখনো পুরো শব্দের মতো পড়া হয়। এটি অক্ষর ধরে পড়া হয় ধরে নিয়ে উত্তর দেওয়া হলো। নিজে মুখে বলে মিলিয়ে নাও।</p>}
            <p className="text-xs text-muted-foreground">এখানে শুধু a আর an-এর মধ্যে বাছাই। শব্দটিতে the লাগবে, না কিছুই লাগবে না, তা পুরো sentence দেখে ঠিক হয়।</p>
          </>
        ) : (
          <>
            <div>
              <span className={label}>sentence</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sentence">
                {ITEMS.map((x, i) => (
                  <button key={x.s} type="button" aria-pressed={i === s.n} aria-label={x.s.replace("___", "…")} onClick={() => set({ n: i, pick: "" })} className={cn(chip(i === s.n), "min-w-10 justify-center")}>{(i + 1).toLocaleString("bn-BD")}</button>
                ))}
              </div>
            </div>
            <p className="rounded-2xl bg-muted/60 px-4 py-3 text-lg font-semibold leading-relaxed" lang="en">{it.s}</p>
            <Seg title="তোমার উত্তর" value={s.pick} onChange={(pick) => set({ pick })} options={[["a", "a"], ["an", "an"], ["the", "the"], ["×", "× (কিছু না)"]] as const} />
            {s.pick && (
              <div aria-live="polite" className="flex flex-col gap-3">
                <p className={cn("rounded-2xl px-4 py-3 text-[15px]", s.pick === it.a ? "bg-success-soft" : "bg-danger-soft")}>
                  <b>{s.pick === it.a ? "ঠিক।" : `ঠিক উত্তর: ${it.a}`}</b> {it.why}
                </p>
                <ol className="flex flex-col gap-1.5">
                  {ASK.slice(0, it.at + 1).map((q, i) => (
                    <li key={q} className={cn("flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-sm font-semibold", i === it.at ? "border-success bg-success-soft" : "border-border text-muted-foreground")}>
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{(i + 1).toLocaleString("bn-BD")}</span>
                      <span className="flex-1">{q}</span>
                      {i === it.at ? <span className="flex items-center gap-1 text-success"><Check className="size-4" /> হ্যাঁ</span> : <span>না</span>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}
      </div>
    </Bench>
  );
}
