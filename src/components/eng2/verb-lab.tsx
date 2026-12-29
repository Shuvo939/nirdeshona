"use client";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "@/components/ict/labs/shared";
import { canPassive, formsOf, STATE, SUBJECTS, TENSES, verbPhrase, type Shape, type Subject, type Tense } from "@/lib/eng2/verbs";
import { cn } from "@/lib/utils";

import { TenseLine, type LineMark } from "./figures";

/*
 * The verb lab: a verb in every tense, active and passive, and what stands before a gap and which form it
 * asks for. Worked out by rules in the browser (lib/eng2/verbs.ts), never by AI.
 */
const T: Record<Tense, { name: string; signal: string; say: string; marks: LineMark[] }> = {
  present: { name: "Simple present", signal: "every day", say: "অভ্যাস বা সাধারণ সত্য", marks: [{ at: 10, to: 95, kind: "repeat", label: "বারবার" }] },
  "present-cont": { name: "Present continuous", signal: "now", say: "এখন চলছে", marks: [{ at: 50, to: 70, kind: "bar", label: "চলছে" }] },
  "present-perf": { name: "Present perfect", signal: "already", say: "শেষ হয়েছে, ফল এখন আছে", marks: [{ at: 38, label: "শেষ" }, { at: 60, label: "ফল", tone: "soft" }] },
  "present-perf-cont": { name: "Present perfect continuous", signal: "for two hours", say: "আগে শুরু, এখনো চলছে", marks: [{ at: 25, to: 62, kind: "bar", label: "তখন থেকে এখনো" }] },
  past: { name: "Simple past", signal: "yesterday", say: "অতীতের নির্দিষ্ট সময়ে শেষ", marks: [{ at: 28, label: "হয়ে গেছে" }] },
  "past-cont": { name: "Past continuous", signal: "at that time", say: "অতীতের এক মুহূর্তে চলছিল", marks: [{ at: 18, to: 42, kind: "bar", label: "চলছিল" }] },
  "past-perf": { name: "Past perfect", signal: "before the bell rang", say: "অতীতের দুটি কাজের আগেরটি", marks: [{ at: 14, label: "আগে" }, { at: 40, label: "পরে", tone: "soft" }] },
  "past-perf-cont": { name: "Past perfect continuous", signal: "for an hour before he came", say: "অতীতের এক ঘটনার আগে পর্যন্ত চলছিল", marks: [{ at: 8, to: 36, kind: "bar", label: "চলছিল" }, { at: 44, label: "ঘটনা", tone: "soft" }] },
  future: { name: "Simple future", signal: "tomorrow", say: "সামনে ঘটবে", marks: [{ at: 82, label: "হবে" }] },
  "future-cont": { name: "Future continuous", signal: "at this time tomorrow", say: "সামনের এক মুহূর্তে চলতে থাকবে", marks: [{ at: 74, to: 94, kind: "bar", label: "চলবে" }] },
  "future-perf": { name: "Future perfect", signal: "by next Friday", say: "সামনের এক সময়ের আগেই শেষ হবে", marks: [{ at: 76, label: "শেষ" }, { at: 93, label: "সেই সময়", tone: "soft" }] },
};

/** What stands before the gap, and the form it asks for. */
const BEFORE = [
  { id: "modal", show: "can, must, should", form: "base", why: "Modal-এর পরে base form।", eg: "He must ___." },
  { id: "did", show: "did not, does not", form: "base", why: "do / does / did-এর পরে base form, tense আগেই বলা হয়ে গেছে।", eg: "He did not ___." },
  { id: "better", show: "had better, would rather", form: "base", why: "had থাকলেও এখানে V3 নয়, base form।", eg: "You had better ___." },
  { id: "let", show: "let him, make him", form: "base", why: "let / make + object-এর পরে to ছাড়া base form।", eg: "Let him ___." },
  { id: "want", show: "want, hope, decide", form: "to", why: "এই verb-গুলোর পরে to + base form।", eg: "I want ___." },
  { id: "enjoy", show: "enjoy, avoid, mind", form: "ing", why: "এই verb-গুলোর পরে V-ing।", eg: "I enjoy ___." },
  { id: "prep", show: "of, by, without, for", form: "ing", why: "Preposition-এর পরে V-ing।", eg: "He is fond of ___." },
  { id: "view", show: "with a view to, look forward to", form: "ing", why: "এখানে to একটি preposition, তাই V-ing।", eg: "I look forward to ___." },
  { id: "has", show: "has, have, had", form: "pp", why: "Perfect: has / have / had-এর পরে V3।", eg: "She has ___." },
  { id: "beact", show: "is, are, was (subject নিজে করছে)", form: "ing", why: "Continuous: be + V-ing।", eg: "She is ___ now." },
  { id: "bepass", show: "is, are, was (subject-এর ওপর হচ্ছে)", form: "pp", why: "Passive: be + V3।", eg: "It is ___ every day." },
  { id: "high", show: "It is high time we", form: "past", why: "এখনো হয়নি এমন কাজ, তাই V2।", eg: "It is high time we ___." },
] as const;
type BeforeId = (typeof BEFORE)[number]["id"];

type S = { mode: "tense" | "before"; verb: string; subject: Subject; tense: Tense; passive: boolean; shape: Shape; before: BeforeId };
const START: S = { mode: "tense", verb: "write", subject: "She", tense: "present", passive: false, shape: "yes", before: "modal" };
const VERBS = ["write", "take", "go", "see", "teach", "play", "stop", "be"];

const EXPERIMENTS: Experiment<S>[] = [
  { title: "He আর s", ask: "Subject **She** থেকে **They** করো। তারপর *না-বোধক* করো। s কোথায় গেল?", see: "They-তে s লাগে না। না-বোধকে **does** নিজেই s নিয়ে নেয়, তাই পরে base form: *She does not write*।", set: { mode: "tense", verb: "write", subject: "She", tense: "present", passive: false, shape: "yes" } },
  { title: "Active থেকে passive", ask: "Subject **It**, tense *Simple past*। Passive চালু করো।", see: "V2-এর জায়গায় **was + V3** এল: *It was written*। কে করল তা জরুরি নয়, কাজটাই জরুরি।", set: { mode: "tense", verb: "write", subject: "It", tense: "past", passive: true, shape: "yes" } },
  { title: "to দেখলেই base?", ask: "ফাঁকের আগে **with a view to** বেছে নাও, তারপর **want**। দুটিতেই to আছে, রূপ আলাদা কেন?", see: "*want to go*-তে to verb-এর অংশ। *with a view to going*-এ to একটি preposition, আর preposition-এর পরে V-ing।", set: { mode: "before", before: "view", verb: "go" } },
  { title: "যার passive হয় না", ask: "Verb **go** নাও, passive চালু করার চেষ্টা করো।", see: "go-র কোনো object নেই, তাই এর passive হয় না। arrive, happen, sleep, die-ও এমন।", set: { mode: "tense", verb: "go", subject: "He", tense: "past", passive: false, shape: "yes" } },
];

export function VerbLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const f = formsOf(s.verb);
  const passiveOk = !!f && canPassive(f.base);
  const v = verbPhrase({ ...s, passive: s.passive && passiveOk });
  const t = T[s.tense];
  const sentence = v ? (s.shape === "ask" ? `${cap(v.aux)} ${s.subject === "I" ? "I" : s.subject.toLowerCase()} ${v.main} ${t.signal}?`.replace(/\s+/g, " ") : `${s.subject} ${v.main} ${t.signal}.`) : null;
  const b = BEFORE.find((x) => x.id === s.before)!;
  const asked = f && { base: f.base, to: `to ${f.base}`, ing: f.ing, pp: f.pp, past: f.base === "be" ? "were" : f.past }[b.form];
  const noObject = b.id === "bepass" && !!f && !passiveOk;
  const reading: Reading = s.mode === "tense" ? [["Tense", t.name], ["বাক্য", sentence ?? "হয় না"]] : [["আগে", b.show], ["রূপ", noObject ? "হয় না" : (asked ?? "")]];
  return (
    <Bench lab="verb" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <Seg value={s.mode} onChange={(mode) => set({ mode })} options={[["tense", "Tense বদলাও"], ["before", "ফাঁকের আগে কী"]] as const} />
        <div>
          <label className="block">
            <span className={label}>Verb (base form)</span>
            <input value={s.verb} onChange={(e) => set({ verb: e.target.value.replace(/[^a-zA-Z]/g, "").toLowerCase().slice(0, 15) })} className={field} spellCheck={false} autoCapitalize="none" autoComplete="off" />
          </label>
          <div className={cn(chipRow, "mt-1.5")}>
            {VERBS.map((x) => (
              <button key={x} type="button" onClick={() => set({ verb: x })} aria-pressed={x === s.verb} className={chip(x === s.verb)}>{x}</button>
            ))}
          </div>
        </div>
        {!f ? (
          <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">একটি ইংরেজি verb লেখো, যেমন write।</p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {([["Base (V1)", f.base], ["V1 + s/es", f.s], ["Past (V2)", f.base === "be" ? "was / were" : f.past], ["V3", f.pp], ["V-ing", f.ing]] as const).map(([k, x]) => (
                <div key={k} className="min-w-0 rounded-2xl bg-muted/60 px-3 py-2">
                  <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
                  <dd className="break-words font-bold">{x}</dd>
                </div>
              ))}
            </dl>
            {f.guess && <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">এই verb আমাদের তালিকায় নেই। রূপগুলো সাধারণ বানানের নিয়মে বানানো, অভিধানে মিলিয়ে নাও।</p>}
          </>
        )}

        {f && s.mode === "tense" && (
          <>
            <Seg title="Subject" value={s.subject} onChange={(subject) => set({ subject })} options={SUBJECTS.map((x) => [x, x] as const)} />
            <div>
              <span className={label}>Tense</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tense">
                {TENSES.map((x) => (
                  <button key={x} type="button" aria-pressed={x === s.tense} onClick={() => set({ tense: x })} className={chip(x === s.tense)}>{T[x].name}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <Seg title="বাক্যের ধরন" value={s.shape} onChange={(shape) => set({ shape })} options={[["yes", "হ্যাঁ-বোধক"], ["no", "না-বোধক"], ["ask", "প্রশ্ন"]] as const} />
              <Seg title="Voice" value={s.passive ? "p" : "a"} onChange={(x) => set({ passive: x === "p" })} options={[["a", "Active"], ["p", "Passive"]] as const} />
            </div>
            <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
              {sentence ? (
                <p className="text-lg font-bold leading-snug">{sentence}</p>
              ) : (
                <p className="font-semibold">এই tense-এর passive ব্যবহার হয় না।</p>
              )}
              <p className="mt-1 text-sm text-background/75">{t.name}: {t.say}</p>
            </div>
            {s.passive && !passiveOk && <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">{f.base}-এর কোনো object হয় না, তাই passive হয় না। ওপরে active রূপটি দেখানো হলো।</p>}
            {STATE.has(f.base) && !s.passive && s.tense.includes("cont") && <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm">{f.base} একটি অবস্থার verb। সাধারণত এর continuous লেখা হয় না।</p>}
            <TenseLine marks={t.marks} caption={`সংকেত: ${t.signal}`} />
          </>
        )}

        {f && s.mode === "before" && (
          <>
            <div>
              <span className={label}>ফাঁকের ঠিক আগে কী আছে?</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="ফাঁকের আগের শব্দ">
                {BEFORE.map((x) => (
                  <button key={x.id} type="button" aria-pressed={x.id === s.before} onClick={() => set({ before: x.id })} className={cn(chip(x.id === s.before), "whitespace-normal text-left")}>{x.show}</button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-foreground px-4 py-3 text-background" aria-live="polite">
              {noObject ? <p className="font-semibold">{f.base}-এর passive হয় না।</p> : <p className="text-lg font-bold leading-snug">{b.eg.replace("___", asked ?? "")}</p>}
              <p className="mt-1 text-sm text-background/75">{b.why}</p>
            </div>
            <p className="text-xs text-muted-foreground">বাক্যটি শুধু রূপ দেখানোর জন্য। কোনো কোনো verb-এ অর্থ পূর্ণ করতে আরও শব্দ লাগে।</p>
          </>
        )}
      </div>
    </Bench>
  );
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
