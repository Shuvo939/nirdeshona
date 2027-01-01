"use client";

import { Fragment, useState } from "react";

import { McqFields, McqPrint, McqResultView } from "@/components/course-kit/mcq-board";
import { OrderBoard } from "@/components/course-kit/order-board";
import { OrderExplained } from "@/components/course-kit/order-runner";
import { PartsFields, PartsPrint, PartsResultView } from "@/components/course-kit/parts-board";
import { ReadExplained, ReadFields, ReadPassage, ReadPrint } from "@/components/course-kit/read-board";
import { WriteAbout, WriteChecks, WriteDisha, WriteModelsView } from "@/components/course-kit/write-runner";
import { blankSet, filledIn, SetExplained, SetFields, WeakRules } from "@/components/eng2/set-fields";
import type { PaperMark } from "@/lib/db/schema";
import { packText } from "@/lib/course-kit/marks-text";
import type { McqResult } from "@/lib/course-kit/mcq-set";
import { answered, askedIn, type PartsAsked, type PartsResult } from "@/lib/course-kit/parts-set";
import { paperMarks } from "@/lib/course-kit/sets";
import { letterAt, type OrderResult } from "@/lib/course-kit/order-set";
import type { PaperPart, PaperView } from "@/lib/course-kit/papers";
import type { ReadResult } from "@/lib/course-kit/read-set";
import { wordsOf, type CheckId, type WriteResult } from "@/lib/course-kit/write";
import type { SetResult } from "@/lib/eng2/marking";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { HALL } from "@/lib/i18n/hall";
import { cn } from "@/lib/utils";

/*
 * One question of a paper in the exam hall (./hall.tsx): written into, and after handing in with its result. Every kind of question a
 * course has is one of three here: a text, sentences to put in order, or a passage with answers in it.
 */
type Own = { part: PaperPart; given: string[]; /** Of a question in parts only these. */ asked?: PartsAsked; /** The paper's id: names the photos of written pages on this device. */ id?: string; locale: Locale };
const photos = (id: string | undefined, part: PaperPart) => `${id ?? ""}.${part.slug}`;
const orderOf = (given: string[], total: number) => given.map((l) => l.charCodeAt(0) - 97).filter((x) => x >= 0 && x < total);

/** Has anything been written? */
export function touched({ item, paper }: PaperPart, given: string[] = [], asked?: PartsAsked) {
  if (paper.parts) return answered(given, paper.parts.tasks.length).some((x, i) => x && askedIn(asked, i));
  if (paper.mcq) return /[a-d]/.test(given[0] ?? "");
  if (item.write || item.order || item.read) return given.some((x) => x.trim());
  return filledIn(paper.open, item, given) > 0;
}

export function PartFields({ part, given, onGiven, asked, id, locale }: Own & { onGiven: (given: string[]) => void }) {
  const t = HALL[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { item, paper } = part;
  if (paper.parts) return <PartsFields paper={paper.parts} asked={asked} given={given} onGiven={onGiven} name={photos(id, part)} locale={locale} />;
  if (paper.mcq) return <McqFields paper={paper.mcq} given={given} onGiven={onGiven} locale={locale} />;
  if (paper.write) {
    const w = paper.write;
    const text = given.join("");
    return (
      <div className="flex flex-col gap-4">
        <p lang="en" className="text-[17px] font-semibold leading-relaxed">{w.ask}</p>
        <WriteAbout paper={w} />
        {w.ideas.length > 0 && (
          <details className="rounded-2xl border border-border px-4 py-3 print:hidden">
            <summary className="min-h-7 cursor-pointer font-semibold">{t.help}</summary>
            <div className="mt-3 flex flex-col gap-4 text-[15px]">
              <div><h3 className="font-bold">{t.ideas}</h3><ul className="mt-1 list-disc pl-5">{w.ideas.map((x) => <li key={x.q}>{x.q}</li>)}</ul></div>
              <div><h3 className="font-bold">{t.plan}</h3><ol className="mt-1 list-decimal pl-5">{w.plan.map((x) => <li key={x.part}><b>{x.part}</b>: {x.say}</li>)}</ol></div>
              <div><h3 className="font-bold">{t.phrases}</h3><ul lang="en" className="mt-1.5 flex flex-wrap gap-1.5">{w.phrases.map((x) => <li key={x} className="rounded-full bg-muted px-3 py-1 text-sm">{x}</li>)}</ul></div>
            </div>
          </details>
        )}
        <div>
          <p className="mb-1.5 flex justify-between gap-3 text-sm print:hidden">
            <b className="tabular-nums">{t.wordsN.replace("{n}", n(wordsOf(text).length))}</b>
            <span className="text-muted-foreground">{t.wordsRange.replace("{a}", n(w.words[0])).replace("{b}", n(w.words[1]))}</span>
          </p>
          <textarea lang="en" value={text} onChange={(e) => onGiven(packText(e.target.value))} rows={16} maxLength={4800} aria-label={t.writeHere} placeholder={t.writeHere} spellCheck={false} autoCorrect="off" className="answer-lines block w-full resize-y rounded-2xl border border-border px-4 text-[17px] outline-none transition focus:border-foreground/40" />
        </div>
      </div>
    );
  }
  if (paper.read) return <ReadFields paper={paper.read} given={given} onGiven={onGiven} locale={locale} />;
  if (item.order) return <OrderBoard sentences={paper.open.cues} order={orderOf(given, paper.open.cues.length)} onChange={(o) => onGiven(paper.open.cues.map((_, i) => (i < o.length ? letterAt(o[i]) : "")))} locale={locale} />;
  return <SetFields set={paper.open} item={item} box={paper.box ?? undefined} given={given.length ? given : blankSet(paper.open, item)} onGiven={onGiven} locale={locale} />;
}

/** The question on paper: its instruction and its text, with lines for the answers and nothing to press. */
export function PrintPart({ part, asked, locale }: { part: PaperPart; asked?: PartsAsked; locale: Locale }) {
  const { item, paper } = part;
  if (paper.parts) return <PartsPrint paper={paper.parts} asked={asked} locale={locale} />;
  if (paper.mcq) return <McqPrint paper={paper.mcq} locale={locale} />;
  const set = paper.open;
  const letter = (i: number) => `(${String.fromCharCode(97 + i)})`;
  const line = (w: string) => <span className={`mx-1 inline-block border-b border-foreground ${w}`}>&nbsp;</span>;
  if (paper.write) return <div><p lang="en" className="text-[17px] font-semibold leading-relaxed">{paper.write.ask}</p><WriteAbout paper={paper.write} /></div>;
  if (paper.read) return <ReadPrint paper={paper.read} />;
  const cue = (c: string) => {
    if (item.id === "narration") return c.split(" → ")[0];
    if (item.rewrite) return <><u>{c.split(" → ")[0]}</u> <b>({c.split(" → ")[1]})</b></>;
    if (item.words) return <u>{c.split(" (")[0]}</u>;
    return <>{line(item.open ? "w-52" : "w-24")}{c && <> ({c})</>}</>;
  };
  return (
    <div lang="en" className="text-[17px] leading-loose">
      {item.ask && <p className="mb-2 font-semibold leading-relaxed">{item.ask}</p>}
      {paper.box && <p className="mb-2 border border-foreground px-3 py-1 text-center">{paper.box.map((b) => b.label).join("; ")}</p>}
      {item.order ? (
        <>
          {set.cues.map((x, i) => <p key={i}>{letter(i)} {x}</p>)}
          <p className="mt-2">{set.cues.map((_, i) => <Fragment key={i}>{line("w-8")}</Fragment>)}</p>
        </>
      ) : (
        <p>{item.marks || item.hunt ? set.pieces[0] : set.pieces.map((x, i) => <Fragment key={i}>{x}{i < set.cues.length && <>{item.id !== "narration" && letter(i)} {cue(set.cues[i])}</>}</Fragment>)}</p>
      )}
      {item.words && <ol className="mt-2 grid grid-cols-2 gap-x-8">{set.cues.map((c, i) => <li key={i}>{letter(i)} {c}{line("w-28")}</li>)}</ol>}
      {item.rewrite && <ol className="mt-2">{set.cues.map((_, i) => <li key={i} className="flex">{letter(i)} <span className="ml-1 flex-1 border-b border-foreground" /></li>)}</ol>}
    </div>
  );
}

/** Marked: what was right, why the rest was not, and where that is taught. */
export function PartResult({ part, given, mark, base, onSelf, onTicks, asked, id, locale }: Own & { mark: PaperMark | undefined; base: string; /** Keeps the learner's own marks for a text; none while the paper is still open. */ onSelf?: (marks: number) => void; /** The points ticked in a question in parts, and the marks they come to. */ onTicks?: (ticks: string[], marks: number) => void }) {
  const t = HALL[locale];
  const lessons = `${base}/${part.unit}`;
  const rules = part.rules ?? {};
  const { item, paper } = part;
  const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
  if (paper.parts) return <PartsResultView paper={paper.parts} asked={asked} res={part.res as PartsResult} given={given} mark={mark} name={photos(id, part)} onTicks={onTicks} locale={locale} />;
  if (paper.mcq) return <McqResultView paper={paper.mcq} res={part.res as McqResult} locale={locale} />;
  if (paper.write) {
    const res = part.res as WriteResult;
    const text = given.join("");
    const links = Object.fromEntries(Object.entries(rules).map(([k, r]) => [k, r.lesson])) as Partial<Record<CheckId, string>>;
    return (
      <div className="flex flex-col gap-5">
        <section className={card}>
          <p lang="en" className="font-semibold leading-relaxed">{paper.write.ask}</p>
          <WriteAbout paper={paper.write} />
          <h3 className="mt-3 text-sm font-bold text-muted-foreground">{t.mine}</h3>
          {text.trim() ? <p lang="en" className="mt-1 whitespace-pre-line text-[17px] leading-relaxed">{text}</p> : <p className="mt-1">{t.nothing}</p>}
        </section>
        {res.checks.length > 0 && (
          <section className={card}>
            <p className="font-bold">{t.formOk.replace("{a}", formatNumber(res.right, locale)).replace("{b}", formatNumber(res.total, locale))}</p>
            <p className="mb-2 text-sm text-muted-foreground">{t.formNote}</p>
            {res.checks.every((c) => c.ok) ? <p>{t.allOk}</p> : <WriteChecks checks={res.checks} rules={links} lessons={lessons} locale={locale} />}
          </section>
        )}
        <WriteModelsView models={res.models} locale={locale} />
        {onSelf && text.trim() && <SelfMarks marks={part.marks} had={mark?.self} onSelf={onSelf} locale={locale} />}
        {text.trim() && <WriteDisha paper={paper.write} text={text} marks={part.marks} locale={locale} />}
      </div>
    );
  }
  if (item.order) {
    const res = part.res as OrderResult;
    return (
      <div className="flex flex-col gap-5">
        {res.right < res.total && <section className={card}><WeakRules gaps={res.places.map((p) => ({ right: p.right, unsure: false, rule: p.line.rule }))} rules={rules} lessons={lessons} locale={locale} /></section>}
        <OrderExplained places={res.places} rules={rules} locale={locale} />
      </div>
    );
  }
  if (paper.read) {
    const res = part.res as ReadResult;
    return (
      <div className="flex flex-col gap-5">
        <section className={card}><ReadPassage paper={paper.read} locale={locale} />{paper.read.ask && <p lang="en" className="mt-3 font-semibold">{paper.read.ask}</p>}</section>
        <ReadExplained paper={paper.read} res={res} locale={locale} />
        {onSelf && res.self < res.marks && <OwnMarks marks={part.marks} had={mark?.self ?? res.self} onSelf={onSelf} locale={locale} />}
      </div>
    );
  }
  const res = part.res as SetResult;
  return (
    <div className="flex flex-col gap-5">
      <section className={card}>
        <SetFields set={paper.open} item={item} box={paper.box ?? undefined} given={given} onGiven={() => {}} res={res} locale={locale} />
        <WeakRules gaps={res.gaps} rules={rules} lessons={lessons} locale={locale} />
      </section>
      <SetExplained set={paper.open} item={item} res={res} rules={rules} lessons={lessons} locale={locale} />
    </div>
  );
}

/** The proposed marks of a passage question, to be put right by the learner where a good answer was told in other words. */
function OwnMarks({ marks, had, onSelf, locale }: { marks: number; had: number; onSelf: (marks: number) => void; locale: Locale }) {
  const t = HALL[locale];
  const [at, setAt] = useState(had);
  const go = (x: number) => (setAt(x), onSelf(x));
  const btn = "grid size-11 place-items-center rounded-full bg-muted text-xl font-bold transition active:scale-95 disabled:opacity-40";
  return (
    <section data-self className="flex flex-wrap items-center gap-3 rounded-3xl bg-card p-4 shadow-soft print:hidden sm:p-5">
      <div className="mr-auto min-w-0 basis-52 flex-1"><h3 className="font-bold">{t.fix}</h3><p className="text-sm text-muted-foreground">{t.fixText}</p></div>
      <button type="button" aria-label={t.less} disabled={at <= 0} onClick={() => go(at - 0.5)} className={btn}>−</button>
      <output className="min-w-16 text-center text-lg font-bold tabular-nums">{formatNumber(at, locale)}/{formatNumber(marks, locale)}</output>
      <button type="button" aria-label={t.more} disabled={at >= marks} onClick={() => go(at + 0.5)} className={btn}>+</button>
    </section>
  );
}

const SHARES = { content: 0.4, form: 0.2, language: 0.2, accuracy: 0.2 };
/** The learner's own marks for a text, side by side with the model. */
function SelfMarks({ marks, had, onSelf, locale }: { marks: number; had?: number; onSelf: (marks: number) => void; locale: Locale }) {
  const t = HALL[locale];
  const n = (x: number) => formatNumber(x, locale);
  const sides = Object.keys(SHARES) as (keyof typeof SHARES)[];
  const [rate, setRate] = useState<Partial<Record<keyof typeof SHARES, number>>>({});
  const all = sides.every((s) => rate[s] !== undefined);
  const total = all ? Math.round(sides.reduce((sum, s) => sum + SHARES[s] * marks * (rate[s]! / 4), 0) * 2) / 2 : had;
  const set = (s: keyof typeof SHARES, v: number) => {
    const next = { ...rate, [s]: v };
    setRate(next);
    if (sides.every((x) => next[x] !== undefined)) onSelf(Math.round(sides.reduce((sum, x) => sum + SHARES[x] * marks * (next[x]! / 4), 0) * 2) / 2);
  };
  return (
    <section data-self className="rounded-3xl bg-card p-4 shadow-soft print:hidden sm:p-5">
      <div className="flex items-center gap-3">
        <h3 className="mr-auto text-lg font-bold">{t.self}</h3>
        {total !== undefined && <span className="shrink-0 rounded-full bg-muted px-3 py-1 font-bold tabular-nums" role="status">{n(total)}/{n(marks)}</span>}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{t.selfText}</p>
      {sides.map((s) => (
        <fieldset key={s} className="mt-3 border-t border-border pt-3">
          <legend className="float-left mb-2 w-full"><b>{t.rubric[s][0]}</b><span className="block text-sm text-muted-foreground">{t.rubric[s][1]}</span></legend>
          <div className="clear-both grid grid-cols-5 gap-1">
            {t.rate.map((r, v) => (
              <button key={r} type="button" aria-pressed={rate[s] === v} onClick={() => set(s, v)} className={cn("min-h-11 rounded-xl px-1 text-xs font-semibold leading-tight transition active:scale-95 sm:text-sm", rate[s] === v ? "bg-foreground text-background" : "bg-muted")}>{r}</button>
            ))}
          </div>
        </fieldset>
      ))}
    </section>
  );
}

/** Marks got and possible so far (the same as scoreOf on the server, which also reads the database). */
export function totalOf(view: Pick<PaperView, "result" | "choose" | "parts">) {
  const list = Object.values(view.result ?? {});
  const known = list.filter((m) => m.score !== null || m.self !== undefined);
  return { ...paperMarks(view.result, view.choose, view.parts.filter((p) => p.item.parts).map((p) => p.slug)), waiting: list.length - known.length };
}
