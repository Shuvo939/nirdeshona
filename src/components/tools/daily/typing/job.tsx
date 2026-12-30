"use client";

import { useState } from "react";

import { ArrowRight, Check, Play, RotateCcw, X } from "@/components/icons";
import type { useConfirm } from "@/components/ui/confirm";
import type { Locale } from "@/lib/i18n/config";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { JOB_RULES, verdict, words, type Lang, type Post, type Result } from "@/lib/tools/daily/typing";
import { paper } from "@/lib/tools/daily/typing-words";
import { cn } from "@/lib/utils";

import { chip, field, Field, fill, softBtn } from "../../base/parts";
import { Segmented, useStored } from "../../ui";
import { Mistakes, time } from "./parts";
import { Board, useRun, type Ended } from "./run";

type T = DailyText["type"];
type Plan = { post: Post | "other"; bn: number; en: number; which: Lang | "both"; minutes: number };
const PLAN: Plan = { post: "office", ...JOB_RULES.posts.office, which: "both", minutes: JOB_RULES.minutes };
const valid = (v: unknown) => {
  const p = v as Plan | null;
  return !!p && ["office", "steno", "other"].includes(p.post) && [p.bn, p.en, p.minutes].every((x) => Number.isFinite(x) && x > 0 && x < 200) && ["bn", "en", "both"].includes(p.which);
};
const TIMES = [2, 5, 10];
const pick = () => Math.floor(Math.random() * 12);
type Step = { at: number; langs: Lang[]; texts: string[]; done: Result[]; resting: boolean };

/** The typing test of a government job, by the recruitment rules: nothing is told until it is over. */
export function JobTest({ T, n, locale, confirm, onEnd }: { T: T; n: (v: number) => string; locale: Locale; confirm: ReturnType<typeof useConfirm>[0]; onEnd: (e: Ended, lang: Lang, passage: string[]) => void }) {
  const [plan, setPlan] = useStored<Plan>("nd.typing.job.v1", PLAN, valid);
  const [step, setStep] = useState<Step | null>(null);
  const name = (l: Lang) => (l === "bn" ? (locale === "bn" ? "বাংলা" : "Bangla") : locale === "bn" ? "ইংরেজি" : "English");
  const begin = () => {
    const langs: Lang[] = plan.which === "both" ? ["bn", "en"] : [plan.which];
    const from = pick();
    setStep({ at: 0, langs, texts: langs.map((l) => paper(l, plan.minutes, from)), done: [], resting: false });
  };

  if (step && step.done.length === step.langs.length)
    return <Report T={T} n={n} plan={plan} step={step} name={name} onAgain={() => setStep(null)} />;
  if (step && !step.resting) {
    const l = step.langs[step.at];
    return (
      <Paper key={step.at} T={T} n={n} lang={l} text={step.texts[step.at]} minutes={plan.minutes} name={name(l)} confirm={confirm}
        onStop={() => setStep(null)}
        onEnd={(e) => {
          onEnd(e, l, words(step.texts[step.at]));
          setStep({ ...step, done: [...step.done, e.result], resting: true });
        }}
      />
    );
  }
  if (step)
    return (
      <section className="flex flex-col items-center gap-4 rounded-2xl bg-card p-8 text-center shadow-soft">
        <p className="font-semibold">{fill(T.nextIs, { l: name(step.langs[step.at]), l2: name(step.langs[step.at + 1]) })}</p>
        <button type="button" data-job-next onClick={() => setStep({ ...step, at: step.at + 1, resting: false })} className={cn(softBtn, "border-transparent bg-primary px-6 text-primary-foreground hover:bg-primary hover:opacity-90")}>
          {fill(T.go, { l: name(step.langs[step.at + 1]) })} <ArrowRight className="size-4" />
        </button>
      </section>
    );

  const speed = (l: Lang) => (
    <Field label={name(l)}>
      <input type="number" inputMode="numeric" min={5} max={120} data-least={l} value={plan[l] || ""} onChange={(e) => setPlan({ ...plan, post: "other", [l]: Math.min(120, Math.max(1, Math.round(+e.target.value) || 1)) })} className={cn(field, "tabular-nums")} />
    </Field>
  );
  return (
    <section data-job className="flex flex-col gap-5 rounded-2xl bg-card p-4 shadow-soft sm:p-6">
      <div>
        <h2 className="text-lg font-bold">{T.jobHead}</h2>
        <ul className="mt-2 grid gap-1.5 text-sm text-muted-foreground">
          {T.jobRules.split("|").map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {fill(x, { m: n(plan.minutes) })}</li>)}
        </ul>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{T.post}</legend>
        <div className="flex flex-wrap gap-2">
          {(["office", "steno", "other"] as const).map((p) => (
            <button key={p} type="button" data-post={p} aria-pressed={plan.post === p} onClick={() => setPlan({ ...plan, post: p, ...(p === "other" ? {} : { ...JOB_RULES.posts[p], minutes: JOB_RULES.minutes }) })} className={chip}>{T[p]}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{T.least}</legend>
          <div className="grid grid-cols-2 gap-2">{speed("bn")}{speed("en")}</div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{T.testMin}</legend>
          <div className="flex gap-2 lg:pt-5">{TIMES.map((m) => <button key={m} type="button" aria-pressed={plan.minutes === m} onClick={() => setPlan({ ...plan, minutes: m })} className={cn(chip, "flex-1 tabular-nums")}>{n(m)}</button>)}</div>
        </fieldset>
      </div>
      <Segmented label={T.lang} value={plan.which} onChange={(which) => setPlan({ ...plan, which })} options={[{ id: "both", label: T.both }, { id: "bn", label: name("bn") }, { id: "en", label: name("en") }]} />
      <button type="button" data-job-start onClick={begin} className={cn(softBtn, "h-12 border-transparent bg-primary text-base text-primary-foreground hover:bg-primary hover:opacity-90 lg:h-12")}><Play className="size-4" /> {T.start}</button>
      <p className="text-xs leading-relaxed text-muted-foreground">{T.source} <a href={JOB_RULES.source} target="_blank" rel="noopener nofollow" className="underline underline-offset-2 hover:text-foreground">{T.sourceName}</a></p>
    </section>
  );
}

function Paper({ T, n, lang, text, minutes, name, confirm, onStop, onEnd }: { T: T; n: (v: number) => string; lang: Lang; text: string; minutes: number; name: string; confirm: ReturnType<typeof useConfirm>[0]; onStop: () => void; onEnd: (e: Ended) => void }) {
  const limit = minutes * 60_000;
  // Handed in early, the speed still goes by the whole time, as in the hall.
  const run = useRun({ text, limit, onEnd: (e) => onEnd(e.ms >= limit || e.result.finished ? e : { ...e, result: { ...e.result, wpm: Math.round(((e.result.wpm * e.ms) / limit) * 10) / 10, gross: Math.round(((e.result.gross * e.ms) / limit) * 10) / 10 } }) });
  return (
    <div data-job-paper={lang} className="flex flex-col gap-3">
      <div className="flex items-center gap-3 px-1">
        <p className="font-semibold">{fill(T.nowIs, { l: name })}</p>
        <p className="ml-auto text-xl font-bold tabular-nums" role="timer">{time(run.going ? run.left : limit, n)}</p>
        <button type="button" aria-label={T.stop} title={T.stop} onClick={async () => (!run.typed || (await confirm({ title: T.stop, text: T.stopText, confirmLabel: T.stop, icon: <X /> }))) && onStop()} className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground lg:size-9"><X className="size-4" /></button>
      </div>
      <Board T={T} lang={lang} want={run.want} typed={run.typed} onType={run.type} off={run.ended} blind tall />
      <button type="button" data-job-hand disabled={!run.going} onClick={async () => (await confirm({ title: T.hand, text: fill(T.handText, { t: time(run.left, n) }), confirmLabel: T.hand, icon: <Check /> })) && run.hand()} className={cn(softBtn, "self-end")}>{T.hand}</button>
    </div>
  );
}

function Report({ T, n, plan, step, name, onAgain }: { T: T; n: (v: number) => string; plan: Plan; step: Step; name: (l: Lang) => string; onAgain: () => void }) {
  const all = step.langs.map((l, i) => ({ l, r: step.done[i], v: verdict(step.done[i], plan[l]) }));
  const ok = all.every((x) => x.v.ok);
  return (
    <section data-job-report={ok ? "pass" : "fail"} aria-live="polite" className="flex flex-col gap-4 rounded-2xl bg-card p-4 shadow-soft sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <span className={cn("grid size-9 place-items-center rounded-full", ok ? "bg-success/15 text-success" : "bg-danger/10 text-danger")}>{ok ? <Check className="size-5" /> : <X className="size-5" />}</span> {ok ? T.pass : T.fail}
      </h2>
      <div className={cn("grid gap-3", all.length > 1 && "xl:grid-cols-2")}>
        {all.map(({ l, r, v }) => (
          <div key={l} className="rounded-xl border border-border p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-semibold">{name(l)}</h3>
              <p className={cn("text-sm font-semibold", v.ok ? "text-success" : "text-danger")}>{v.ok ? T.pass : v.why === "slips" ? T.whySlips : T.whySlow}</p>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
              <div><dd className="text-xl font-bold tabular-nums text-foreground">{n(r.wpm)}</dd><dt>{T.net}</dt><dd>{fill(T.need, { n: n(plan[l]) })}</dd></div>
              <div><dd className="text-xl font-bold tabular-nums text-foreground">{n(r.gross)}</dd><dt>{T.gross}</dt></div>
              <div><dd className="text-xl font-bold tabular-nums text-foreground">{n(r.slips)}%</dd><dt>{T.slips}</dt></div>
            </dl>
            <Mistakes T={T} n={n} lang={l} r={r} />
          </div>
        ))}
      </div>
      <button type="button" onClick={onAgain} className={cn(softBtn, "self-start")}><RotateCcw className="size-4" /> {T.again_}</button>
    </section>
  );
}
