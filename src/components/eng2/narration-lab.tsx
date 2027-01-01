"use client";

import { Bench, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { ArrowRight } from "@/components/icons";
import { fits, KINDS, LISTENERS, narrate, SPEAKERS, TENSE_CHOICES, WORKS, type Choice, type Kind, type Talk } from "@/lib/eng2/narrate";

/* The narration machine: choose who says what to whom, and watch each part change in turn. Rules, no AI. */
type S = Talk;
const START: S = { who: "Rina", to: "me", about: "I", kind: "say", tense: "present-perf", work: 1, says: false };
const KIND_BN: Record<Kind, string> = { say: "কথা", ask: "হ্যাঁ-না প্রশ্ন", why: "Why প্রশ্ন", order: "আদেশ", forbid: "নিষেধ", please: "অনুরোধ", let: "Let us" };
const TENSE_BN: Record<Choice, string> = { present: "Present", "present-cont": "Continuous", "present-perf": "Perfect", past: "Past", future: "will", can: "can" };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "said আর says", ask: "**says** করো। কোন কোন ধাপ থেমে গেল?", see: "tense, সময় আর জায়গা একই রইল। শুধু pronoun আর জোড়ার শব্দ বদলাল।", set: { kind: "say", tense: "future", says: false } },
  { title: "you কার দিকে যায়?", ask: "কথাটি **you** নিয়ে করো। তারপর শ্রোতা me থেকে the boys করো।", see: "you সব সময় শ্রোতার দিকে যায়: me হলে I, the boys হলে they।", set: { kind: "say", about: "you", to: "me" } },
  { title: "we, না they?", ask: "**Let us** বেছে নাও। শ্রোতা **me** থেকে **Tuli** করো।", see: "আমি দলে থাকলে **we should**, না থাকলে **they should**।", set: { kind: "let", to: "me", work: 2 } },
];

export function NarrationLab(props: Partial<S>) {
  const bench = useBench<S>({ ...START, ...props });
  const { s, set } = bench;
  const ok = fits(s);
  const n = narrate(s);
  const plain = s.kind === "say" || s.kind === "ask" || s.kind === "why";
  const reading: Reading = ok ? [["Direct", n.direct], ["Indirect", n.indirect]] : [["Sentence", "এই জোড়া ব্যবহার হয় না"]];
  return (
    <Bench lab="narration" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <Seg title="কে বলছে" value={s.who} onChange={(who) => set({ who })} options={SPEAKERS.map((x) => [x, x] as const)} />
          <Seg title="কাকে" value={s.to} onChange={(to) => set({ to })} options={LISTENERS.map((x) => [x, x] as const)} />
          <Seg title="Reporting verb" value={s.says ? "says" : "said"} onChange={(x) => set({ says: x === "says" })} options={[["said", "said"], ["says", "says"]] as const} />
        </div>
        <Seg title="কথার ধরন" value={s.kind} onChange={(kind) => set({ kind })} options={KINDS.map((x) => [x, KIND_BN[x]] as const)} />
        {plain && (
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Seg title="কাকে নিয়ে" value={s.about} onChange={(about) => set({ about })} options={[["I", "I"], ["you", "you"]] as const} />
            <Seg title="Tense" value={s.tense} onChange={(tense) => set({ tense })} options={TENSE_CHOICES.map((x) => [x, TENSE_BN[x]] as const)} />
          </div>
        )}
        <Seg title="কাজ" value={s.work} onChange={(work) => set({ work })} options={WORKS.map((x, i) => [i, `${x.verb} ${x.rest.replace("{my} ", "… ")}`] as const)} />
        {!ok ? (
          <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm">need একটি অবস্থার verb। এর continuous, আদেশ বা প্রস্তাব হয় না। অন্য কাজ বেছে নাও।</p>
        ) : (
          <>
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="rounded-2xl border border-border px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground">Direct</p>
                <p className="text-lg font-semibold leading-snug" lang="en">{n.direct}</p>
              </div>
              <div className="rounded-2xl bg-foreground px-4 py-3 text-background">
                <p className="text-xs font-semibold text-background/70">Indirect</p>
                <p className="text-lg font-bold leading-snug" lang="en">{n.indirect}</p>
              </div>
            </div>
            <ol className="overflow-hidden rounded-2xl border border-border">
              {n.steps.map((x, i) => (
                <li key={x.name} className="border-b border-border px-4 py-2.5 last:border-b-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{(i + 1).toLocaleString("bn-BD")}</span>
                    <span className="text-sm font-semibold text-muted-foreground">{x.name}</span>
                    <span className="font-semibold" lang="en">{x.from}</span>
                    <ArrowRight className="size-4 text-muted-foreground" aria-label="থেকে" />
                    <b className={x.from === x.to ? "" : "text-success"} lang="en">{x.to}</b>
                  </p>
                  <p className="pl-8 text-sm text-muted-foreground">{x.why}</p>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </Bench>
  );
}
