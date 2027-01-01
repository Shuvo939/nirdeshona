"use client";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "@/components/ict/labs/shared";
import { degreeLines, degreesOf, JOINED, PEOPLE, SCENES, TURNED, voices, type Family, type Rank } from "@/lib/eng2/change";
import { TENSES, type Shape, type Tense } from "@/lib/eng2/verbs";
import { cn } from "@/lib/utils";

import { TENSE_INFO } from "./tense-info";

/*
 * The transformation lab: voice and degree by rules for whatever is chosen, and one idea in its forms (simple,
 * complex, compound; affirmative, negative, question, exclamation) with the part that changes marked. No AI.
 */
type S = { mode: "voice" | "degree" | "join" | "turn"; who: number; scene: number; tense: Tense; shape: Shape; word: string; rank: Rank; n: number };
const START: S = { mode: "voice", who: 1, scene: 0, tense: "past", shape: "yes", word: "tall", rank: "top", n: 0 };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "being কখন আসে?", ask: "Tense **Simple past** থেকে **Past continuous** করো। passive-এ কী যোগ হলো?", see: "**was written** থেকে **was being written**। চলতে থাকা কাজে being লাগে, না হলে মনে হয় কাজ শেষ।", set: { mode: "voice", scene: 0, tense: "past", shape: "yes" } },
  { title: "একা সেরা, না দলে?", ask: "**একাই সেরা** থেকে **সেরাদের একজন** করো। Positive sentence-টির শুরু দেখো।", see: "**No other boy … is** থেকে **Very few boys … are**। একা হলে সমান কেউ নেই, দলে হলে অল্প কয়েকজন আছে।", set: { mode: "degree", word: "brave", rank: "top" } },
  { title: "আসল কথা কি বদলায়?", ask: "তিনটি sentence-এই **he works hard** খুঁজে বের করো।", see: "তিন রূপেই একই আছে। শুধু অন্য অংশের জোড়ার শব্দ আর গঠন বদলেছে।", set: { mode: "join", n: 0 } },
];

export function ChangeLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const scene = SCENES[s.scene] ?? SCENES[0];
  const v = voices(PEOPLE[s.who] ?? PEOPLE[0], scene, s.tense, s.shape);
  const d = degreesOf(s.word);
  const lines = degreeLines(s.word, s.rank);
  const list = s.mode === "join" ? JOINED : TURNED;
  const fam = list[s.n] ?? list[0];
  const reading: Reading =
    s.mode === "voice" ? [["Active", v.active], ["Passive", v.passive ?? "ব্যবহার হয় না"]] : s.mode === "degree" ? (lines ?? [["শব্দ", s.word || "নেই"]]) : fam.rows.map(([a, b]) => [a, b] as [string, string]);
  const row = (name: string, text: React.ReactNode, note?: string) => (
    <div key={name} className="rounded-2xl border border-border px-4 py-3">
      <p className="text-xs font-semibold text-muted-foreground">{name}</p>
      <p className="text-lg font-semibold leading-snug" lang="en">{text}</p>
      {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
    </div>
  );
  return (
    <Bench lab="change" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => set({ mode, n: 0 })} options={[["voice", "Voice"], ["degree", "Degree"], ["join", "Simple, complex"], ["turn", "Negative, প্রশ্ন"]] as const} />
        {s.mode === "voice" && (
          <>
            <Seg title="কে করছে" value={s.who} onChange={(who) => set({ who })} options={PEOPLE.map((x, i) => [i, x.say] as const)} />
            <Seg title="কাজ" value={s.scene} onChange={(x) => set({ scene: x })} options={SCENES.map((x, i) => [i, `${x.verb} ${x.object}`] as const)} />
            <div>
              <span className={label}>Tense</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tense">
                {TENSES.filter((x) => !x.endsWith("perf-cont")).map((x) => (
                  <button key={x} type="button" aria-pressed={x === s.tense} onClick={() => set({ tense: x })} className={chip(x === s.tense)}>{TENSE_INFO[x].name}</button>
                ))}
              </div>
            </div>
            <Seg title="Sentence-এর ধরন" value={s.shape} onChange={(shape) => set({ shape })} options={[["yes", "Affirmative"], ["no", "Negative"], ["ask", "প্রশ্ন"]] as const} />
            <div className="flex flex-col gap-2" aria-live="polite">
              {row("Active", v.active, `verb: ${v.activeVerb}`)}
              {v.passive ? row("Passive", v.passive, `verb: ${v.passiveVerb}`) : <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm">এই tense-এর passive সাধারণত ব্যবহার হয় না।</p>}
            </div>
            {v.passive && <p className="rounded-2xl bg-muted/60 px-4 py-2.5 text-sm">“{scene.object}” সামনে এল{scene.object !== scene.front && <> আর হলো <b lang="en">{scene.front}</b></>}। be বসল নতুন subject আর একই tense দেখে, শেষে V3।</p>}
          </>
        )}
        {s.mode === "degree" && (
          <>
            <div>
              <label className="block">
                <span className={label}>একটি adjective লেখো</span>
                <input value={s.word} onChange={(e) => set({ word: e.target.value.replace(/[^a-zA-Z]/g, "").slice(0, 16) })} className={field} lang="en" spellCheck={false} autoCapitalize="none" autoComplete="off" />
              </label>
              <div className={cn(chipRow, "mt-1.5")}>
                {["tall", "good", "big", "happy", "honest", "popular", "bad"].map((x) => (
                  <button key={x} type="button" lang="en" aria-pressed={x === s.word} onClick={() => set({ word: x })} className={chip(x === s.word)}>{x}</button>
                ))}
              </div>
            </div>
            <Seg title="তুলনাটি কেমন" value={s.rank} onChange={(rank) => set({ rank })} options={[["top", "একাই সেরা"], ["group", "সেরাদের একজন"], ["two", "দুজনের মধ্যে"], ["same", "দুজন সমান"]] as const} />
            <div className="flex flex-col gap-2" aria-live="polite">
              {lines ? lines.map(([a, b]) => row(a, b)) : <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm">একটি ইংরেজি adjective লেখো, যেমন tall।</p>}
            </div>
            {d?.guess && <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm">শব্দটি আমাদের তালিকায় নেই। রূপগুলো বানানের নিয়মে বানানো, অভিধানে মিলিয়ে নাও। শব্দটি মানুষের গুণ না হলে sentence-টি বেমানানও লাগতে পারে।</p>}
          </>
        )}
        {(s.mode === "join" || s.mode === "turn") && (
          <>
            <Seg title="কোন অর্থ" value={s.n} onChange={(n) => set({ n })} options={list.map((x, i) => [i, x.bn] as const)} />
            <Forms fam={fam} row={row} />
            <p className="rounded-2xl bg-foreground px-4 py-3 text-sm text-background">{fam.tell}</p>
          </>
        )}
      </div>
    </Bench>
  );
}

function Forms({ fam, row }: { fam: Family; row: (name: string, text: React.ReactNode) => React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {fam.rows.map(([name, text, part]) => {
        const at = text.indexOf(part);
        return row(name, <>{text.slice(0, at)}<mark className="rounded-md bg-success-soft px-1 text-success">{part}</mark>{text.slice(at + part.length)}</>);
      })}
    </div>
  );
}
