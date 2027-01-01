"use client";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "@/components/ict/labs/shared";
import { PAIRS, tenseOf } from "@/lib/eng2/times";
import { TENSES, verbPhrase, type Tense } from "@/lib/eng2/verbs";
import { cn } from "@/lib/utils";

import { TenseLine } from "./figures";
import { TENSE_INFO as T } from "./tense-info";

/*
 * The tense lab: where each tense stands on the line of time, the tense a time phrase asks for (by rules, or "can't
 * say"), and tenses that get mixed up side by side. In the browser, without AI.
 */
type S = { mode: "map" | "time" | "pair"; tense: Tense; time: string; pair: number };
const START: S = { mode: "map", tense: "present", time: "two days ago", pair: 0 };
const TIMES = ["two days ago", "now", "every Friday", "since morning", "just", "tomorrow", "by next Friday", "in 1971", "today"];
const GROUPS: [string, Tense[]][] = [
  ["অতীত", TENSES.filter((x) => x.startsWith("past"))],
  ["বর্তমান", TENSES.filter((x) => x.startsWith("present"))],
  ["ভবিষ্যৎ", TENSES.filter((x) => x.startsWith("future"))],
];
const EXPERIMENTS: Experiment<S>[] = [
  { title: "today কোন tense?", ask: "**today** লেখো। তারপর **yesterday**।", see: "yesterday শেষ হয়ে গেছে, তাই সব সময় past। today এখনো চলছে: *I went today, I am going today, I will go today* তিনটিই হয়।", set: { mode: "time", time: "today" } },
  { title: "ago আর since", ask: "**two hours ago** লেখো, তারপর **since 8 o'clock**।", see: "ago একটি বিন্দু: কাজ শেষ, V2। since থেকে রেখা শুরু হয়ে এখন পর্যন্ত আসে: have been + V-ing।", set: { mode: "time", time: "two hours ago" } },
  { title: "কলমটি কোথায়?", ask: "**মিলিয়ে দেখো** খুলে প্রথম জোড়াটি পড়ো। কোন sentence-এ কলমটি এখনো নেই?", see: "**have lost** বললে ফল এখনো আছে: কলমটি নেই। **lost** শুধু গতকালের ঘটনা বলে, পরে পাওয়া গেছে কি না জানা যায় না।", set: { mode: "pair", pair: 0 } },
];

export function TenseLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const says = tenseOf(s.time);
  const pair = PAIRS[s.pair] ?? PAIRS[0];
  const sample = (t: Tense) => `She ${verbPhrase({ verb: "write", subject: "She", tense: t, passive: false, shape: "yes" })!.main} ${T[t].signal}.`;
  const reading: Reading =
    s.mode === "map" ? [["Tense", T[s.tense].name], ["Sentence", sample(s.tense)]] : s.mode === "time" ? [["সময়", s.time || "নেই"], ["Tense", says?.tense ? T[says.tense].name : "বলা যায় না"]] : [[T[pair.a].name, pair.sa], [T[pair.b].name, pair.sb]];
  const note = "rounded-2xl bg-warning-soft px-4 py-3 text-sm";
  return (
    <Bench lab="tense" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => set({ mode })} options={[["map", "মানচিত্র"], ["time", "সময়ের শব্দ"], ["pair", "মিলিয়ে দেখো"]] as const} />
        {s.mode === "map" && (
          <>
            {GROUPS.map(([name, list]) => (
              <div key={name}>
                <span className={label}>{name}</span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={name}>
                  {list.map((x) => (
                    <button key={x} type="button" aria-pressed={x === s.tense} onClick={() => set({ tense: x })} className={chip(x === s.tense)}>{T[x].name.replace(/^(Simple|Past|Present|Future) (?=perfect|continuous)/, "").replace(/^Simple .*/, "simple")}</button>
                  ))}
                </div>
              </div>
            ))}
            <Answer title={sample(s.tense)} text={`${T[s.tense].name}: ${T[s.tense].say}`} />
            <TenseLine marks={T[s.tense].marks} caption={T[s.tense].name} />
          </>
        )}
        {s.mode === "time" && (
          <>
            <div>
              <label className="block">
                <span className={label}>সময়ের শব্দটি ইংরেজিতে লেখো</span>
                <input value={s.time} onChange={(e) => set({ time: e.target.value.slice(0, 40) })} className={field} lang="en" spellCheck={false} autoCapitalize="none" autoComplete="off" />
              </label>
              <div className={cn(chipRow, "mt-1.5")}>
                {TIMES.map((x) => (
                  <button key={x} type="button" lang="en" aria-pressed={x === s.time} onClick={() => set({ time: x })} className={chip(x === s.time)}>{x}</button>
                ))}
              </div>
            </div>
            <div aria-live="polite" className="flex flex-col gap-4">
              {says?.tense ? (
                <>
                  <Answer title={T[says.tense].name} text={says.why} />
                  {says.also && <p className={note}><b>তবে:</b> {says.also}</p>}
                  <TenseLine marks={T[says.tense].marks} caption={T[says.tense].say} />
                </>
              ) : (
                <p className={note}>{says?.why ?? "এটি আমাদের নিয়মে ধরা পড়ছে না, তাই আন্দাজ করছি না। ago, since, for, every, next, by দিয়ে লিখে দেখো।"}</p>
              )}
            </div>
          </>
        )}
        {s.mode === "pair" && (
          <>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="কোন দুটি">
              {PAIRS.map((x, i) => (
                <button key={i} type="button" aria-pressed={i === s.pair} onClick={() => set({ pair: i })} className={cn(chip(i === s.pair), "whitespace-normal text-left")}>{T[x.a].name} / {T[x.b].name}</button>
              ))}
            </div>
            <TenseLine rows={[{ name: pair.sa, marks: T[pair.a].marks }, { name: pair.sb, marks: T[pair.b].marks }]} caption={`${T[pair.a].name} আর ${T[pair.b].name}`} />
            <Answer title={`${pair.sa} / ${pair.sb}`} text={pair.tell} />
          </>
        )}
      </div>
    </Bench>
  );
}

const Answer = ({ title, text }: { title: string; text: string }) => (
  <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
    <p className="text-lg font-bold leading-snug" lang="en">{title}</p>
    <p className="mt-1 text-sm text-background/75">{text}</p>
  </div>
);
