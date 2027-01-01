"use client";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "@/components/ict/labs/shared";
import { findPrep, PREPS, timePrep } from "@/lib/eng2/prepositions";
import { cn } from "@/lib/utils";

import { PATH_IDS, PLACE_IDS, PrepPicture } from "./preposition-figures";

/*
 * The preposition lab: the preposition a word takes (from our list, never a guess), at / on / in for a time,
 * and pictures of place and movement. In the browser, without AI.
 */
const SAY: Record<string, [string, string]> = {
  in: ["ভেতরে, চারপাশ ঘেরা", "The ball is in the box."],
  on: ["গায়ে বা উপরে লেগে আছে", "The ball is on the box."],
  over: ["ঠিক উপরে, ছোঁয়নি", "The ball is flying over the box."],
  under: ["ঠিক নিচে", "The ball is under the table."],
  beside: ["পাশে", "The ball is beside the box."],
  between: ["দুটির মাঝখানে", "The ball is between the two boxes."],
  behind: ["পেছনে", "The ball is behind the box."],
  among: ["অনেকগুলোর মধ্যে", "The ball is among the boxes."],
  at: ["একটি বিন্দু বা ঠিকানা", "We met at the bus stop."],
  to: ["গন্তব্য", "He went to the shop."],
  into: ["বাইরে থেকে ভেতরে", "He went into the room."],
  "out of": ["ভেতর থেকে বাইরে", "He came out of the room."],
  across: ["এপার থেকে ওপার", "She walked across the road."],
  through: ["ভেতর দিয়ে", "We walked through the forest."],
  along: ["বরাবর", "We walked along the river."],
  towards: ["দিকে, পৌঁছানো বলা নেই", "The child ran towards the ball."],
};
const KIND = { v: "verb", a: "adjective", n: "noun", s: "phrase" };
const PICS = [...PLACE_IDS, ...PATH_IDS];

type S = { mode: "word" | "time" | "place"; word: string; time: string; pic: string };
const START: S = { mode: "word", word: "depend", time: "Friday", pic: "in" };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "এক শব্দ, চার অর্থ", ask: "**look** লেখো। চারটি preposition আসবে। কোনটি যত্ন, কোনটি খোঁজা?", see: "look **after** যত্ন, look **for** খোঁজা, look **into** তদন্ত, look **at** তাকানো। পরের শব্দ দেখে বাছতে হয়।", set: { mode: "word", word: "look" } },
  { title: "যার কিছুই লাগে না", ask: "**discuss** লেখো, তারপর **enter** আর **marry**।", see: "বাংলায় \"নিয়ে\", \"তে\", \"সাথে\" আছে বলে preposition বসাতে ইচ্ছা করে। ইংরেজিতে এরা সরাসরি object নেয়।", set: { mode: "word", word: "discuss" } },
  { title: "সকাল, কিন্তু কোন দিনের?", ask: "**the morning** লেখো, তারপর **Friday morning**। preposition বদলাল কেন?", see: "শুধু সকাল হলে **in the morning**। দিনের নাম এলে দিনটিই জেতে: **on Friday morning**।", set: { mode: "time", time: "the morning" } },
];

export function PrepositionLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const f = findPrep(s.word);
  const t = timePrep(s.time);
  const say = SAY[s.pic] ?? SAY.in;
  const reading: Reading =
    s.mode === "word" ? [["শব্দ", s.word || "নেই"], ["Preposition", f.rows.map((x) => x.p).join(", ") || (f.none ? "কিছু নয়" : "তালিকায় নেই")]] : s.mode === "time" ? [["সময়", s.time || "নেই"], ["Preposition", t?.p ?? "বলা যায় না"]] : [["Preposition", s.pic], ["Sentence", say[1]]];
  const input = (value: string, onChange: (v: string) => void, title: string) => (
    <label className="block">
      <span className={label}>{title}</span>
      <input value={value} onChange={(e) => onChange(e.target.value.slice(0, 30))} className={field} spellCheck={false} autoCapitalize="none" autoComplete="off" />
    </label>
  );
  const chips = (all: string[], on: string, pick: (x: string) => void) => (
    <div className={cn(chipRow, "mt-1.5")}>
      {all.map((x) => (
        <button key={x} type="button" onClick={() => pick(x)} aria-pressed={x === on} className={chip(x === on)}>{x}</button>
      ))}
    </div>
  );
  const note = "rounded-2xl bg-warning-soft px-3 py-2 text-sm";
  return (
    <Bench lab="preposition" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => set({ mode })} options={[["word", "শব্দের জোড়া"], ["time", "সময়"], ["place", "জায়গা ও পথ"]] as const} />
        {s.mode === "word" && (
          <>
            <div>
              {input(s.word, (v) => set({ word: v.replace(/[^a-zA-Z ]/g, "") }), "একটি verb, adjective বা noun লেখো")}
              {chips(["depend", "look", "agree", "good", "senior", "key", "discuss"], s.word, (word) => set({ word }))}
            </div>
            <div aria-live="polite" className="flex flex-col gap-2">
              {f.rows.map((x) => (
                <div key={x.k + x.p} className="rounded-2xl border border-border px-4 py-3">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <b className="text-lg" lang="en">{x.w} <span className="text-success">{x.p}</span></b>
                    <span className="text-xs text-muted-foreground">{KIND[x.k]}</span>
                    <span className="ml-auto text-sm font-semibold">{x.bn}</span>
                  </p>
                  <p className="text-[15px] text-muted-foreground" lang="en">{x.eg}</p>
                </div>
              ))}
              {f.none && <p className="rounded-2xl bg-foreground px-4 py-3 text-background"><b>এর পরে কোনো preposition বসে না।</b> <span lang="en">{f.none}</span></p>}
              {!f.rows.length && !f.none && (
                <div className={note}>
                  <p>{s.word.trim() ? "শব্দটি আমাদের তালিকায় নেই, তাই আন্দাজ করছি না। অভিধানে দেখে নাও।" : "একটি ইংরেজি শব্দ লেখো।"}</p>
                  {f.near.length > 0 && <div className="mt-1">{chips(f.near, s.word, (word) => set({ word }))}</div>}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">তালিকায় {PREPS.length.toLocaleString("bn-BD")}টি জোড়া আছে, পরীক্ষায় কাজে লাগে এমনগুলো।</p>
          </>
        )}
        {s.mode === "time" && (
          <>
            <div>
              {input(s.time, (time) => set({ time }), "সময়টি ইংরেজিতে লেখো")}
              {chips(["7 am", "Friday", "the morning", "Friday morning", "night", "1971", "16 December", "last week"], s.time, (time) => set({ time }))}
            </div>
            {t ? (
              <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
                <p className="text-lg font-bold" lang="en">{t.p === "×" ? "" : `${t.p} `}{s.time.trim().replace(/^(at|on|in)\s+/i, "")}</p>
                <p className="mt-1 text-sm text-background/75">{t.why}</p>
              </div>
            ) : (
              <p className={note}>এটি আমাদের নিয়মে ধরা পড়ছে না। দিন, তারিখ, মাস, বছর বা ঘড়ির সময় লিখে দেখো।</p>
            )}
          </>
        )}
        {s.mode === "place" && (
          <>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preposition">
              {PICS.map((x) => (
                <button key={x} type="button" aria-pressed={x === s.pic} onClick={() => set({ pic: x })} className={chip(x === s.pic)}>{x}</button>
              ))}
            </div>
            <div className="flex flex-col items-center gap-1 rounded-2xl border border-border px-4 py-5 text-center" aria-live="polite">
              <PrepPicture p={s.pic} className="h-36" />
              <b className="text-lg" lang="en">{say[1]}</b>
              <span className="text-sm text-muted-foreground">{say[0]}</span>
            </div>
          </>
        )}
      </div>
    </Bench>
  );
}
