"use client";

import { useState } from "react";

import { CircleCheck, CircleX } from "@/components/icons";
import { packMcq, unpackMcq, type McqPaper, type McqResult, type McqTask } from "@/lib/course-kit/mcq-set";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { cn } from "@/lib/utils";

import { IctMarkdown, M } from "./maths";

const ROMAN = ["i", "ii", "iii"];
/** The places (from 0) of the questions on the stem that begins at `i`. */
const lastOfStem = (tasks: McqTask[], i: number) => {
  let to = i;
  while (to + 1 < tasks.length && tasks[to + 1].stem === tasks[i].stem) to++;
  return to;
};

/** A question as a paper prints it: its stem (once, above the first that needs it), the question, its statements. */
function Head({ tasks, i, locale }: { tasks: McqTask[]; i: number; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const n = (x: number) => formatNumber(x, locale);
  const q = tasks[i];
  return (
    <>
      {q.stem && tasks[i - 1]?.stem !== q.stem && (
        <div className="mb-3 rounded-2xl bg-muted/60 p-3.5">
          <p className="mb-1 text-sm font-bold text-muted-foreground">{t.about.replace("{a}", n(i + 1)).replace("{b}", n(lastOfStem(tasks, i) + 1))}</p>
          <IctMarkdown className="prose-nd max-w-none text-[15px] leading-relaxed [&>*+p]:mt-2! [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{q.stem}</IctMarkdown>
        </div>
      )}
      <div id={`mcq-${i + 1}`} className="scroll-mt-52 text-[16px] font-semibold leading-relaxed"><span className="mr-1.5">{n(i + 1)}.</span><M>{q.q}</M></div>
      {q.says && (
        <div className="mt-1.5 pl-6 text-[15px] leading-relaxed">
          {q.says.map((s, k) => <p key={k}>{ROMAN[k]}. <M>{s}</M></p>)}
          <p className="mt-1 font-semibold">{t.which}</p>
        </div>
      )}
    </>
  );
}

export function McqFields({ paper, given, onGiven, locale }: { paper: McqPaper; given: string[]; onGiven: (given: string[]) => void; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const picks = unpackMcq(given, paper.tasks.length);
  const n = (x: number) => formatNumber(x, locale);
  return (
    <ol className="flex flex-col gap-6">
      {paper.tasks.map((q, i) => (
        <li key={i} data-mcq={i + 1}>
          <Head tasks={paper.tasks} i={i} locale={locale} />
          <div role="radiogroup" aria-label={n(i + 1)} className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {q.options.map((o, k) => {
              const on = picks[i] === k;
              return (
                <button key={k} type="button" role="radio" aria-checked={on} onClick={() => onGiven(packMcq(picks.map((p, x) => (x === i ? (on ? null : k) : p))))} className={cn("flex min-h-11 items-center gap-3 rounded-2xl border px-3 py-2 text-left text-[15px] leading-snug transition active:scale-[0.99]", on ? "border-foreground bg-muted font-semibold" : "border-border hover:border-foreground/40")}>
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold", on ? "border-foreground bg-foreground text-background" : "border-border")}>{t.letters[k]}</span>
                  <span className="min-w-0"><M>{o}</M></span>
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function McqResultView({ paper, res, chapterOf, locale }: { paper: McqPaper; res: McqResult; /** A chapter's name and address by its number. */ chapterOf?: (unit: number) => string; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const n = (x: number) => formatNumber(x, locale);
  const wrong = res.tasks.filter((x) => !x.right).length;
  const [only, setOnly] = useState(wrong > 0 && wrong < res.total);
  const units = [...new Set(res.tasks.map((x) => x.unit))].sort((a, b) => a - b).map((u) => ({ u, all: res.tasks.filter((x) => x.unit === u) }));
  const chip = (on: boolean) => cn("min-h-10 rounded-full border px-4 text-sm font-semibold", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5" data-mcq-result>
      {units.length > 1 && (
        <div className="mb-4">
          <h3 className="mb-2 font-bold">{t.byUnit}</h3>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {units.map(({ u, all }) => <li key={u} className="flex items-center justify-between gap-2 rounded-2xl border border-border px-3 py-2 text-sm"><span className="truncate">{chapterOf?.(u) ?? t.unitN.replace("{n}", n(u))}</span><b className="shrink-0 tabular-nums">{n(all.filter((x) => x.right).length)}/{n(all.length)}</b></li>)}
          </ul>
        </div>
      )}
      {wrong === 0 ? <p className="mb-4 font-semibold text-success">{t.allRight}</p> : (
        <div className="mb-4 flex flex-wrap gap-2 print:hidden">
          <button type="button" aria-pressed={only} onClick={() => setOnly(true)} className={chip(only)}>{t.onlyWrong.replace("{n}", n(wrong))}</button>
          <button type="button" aria-pressed={!only} onClick={() => setOnly(false)} className={chip(!only)}>{t.all}</button>
        </div>
      )}
      <ol className="flex flex-col gap-5">
        {paper.tasks.map((q, i) => {
          const r = res.tasks[i];
          if (only && r.right) return null;
          const word = (k: number) => `${t.letters[k]}. ${q.options[k]}`;
          return (
            <li key={i} className="border-t border-border pt-4 first:border-t-0 first:pt-0">
              {/* Its stem stands above every shown question of it, whichever are hidden. */}
              <Head tasks={only && q.stem && res.tasks.slice(0, i).every((x, k) => x.right || paper.tasks[k].stem !== q.stem) ? paper.tasks.map((x, k) => (k < i && x.stem === q.stem ? { ...x, stem: undefined } : x)) : paper.tasks} i={i} locale={locale} />
              <p className={cn("mt-2 flex items-start gap-2 text-[15px]", r.right ? "text-success" : r.pick === null ? "text-muted-foreground" : "text-danger")}>
                {r.right ? <CircleCheck className="mt-0.5 size-5 shrink-0" /> : <CircleX className="mt-0.5 size-5 shrink-0" />}
                <span>{r.right ? t.right : r.pick === null ? t.empty : t.wrong}{r.pick !== null && <>: <M>{word(r.pick)}</M></>}</span>
              </p>
              {!r.right && <p className="mt-1 pl-7 text-[15px] font-semibold"><M>{t.answer.replace("{x}", word(r.a))}</M></p>}
              <p className="mt-1 pl-7 text-[15px] leading-relaxed text-muted-foreground"><M>{r.why}</M></p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** As printed: options in one or two columns, nothing to press. */
export function McqPrint({ paper, locale }: { paper: McqPaper; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  return (
    <ol className="flex flex-col gap-3">
      {paper.tasks.map((q, i) => (
        <li key={i} className="break-inside-avoid">
          <Head tasks={paper.tasks} i={i} locale={locale} />
          <div className="mt-1 grid grid-cols-2 gap-x-6 pl-6 text-[15px]">{q.options.map((o, k) => <p key={k}>{t.letters[k]}) <M>{o}</M></p>)}</div>
        </li>
      ))}
    </ol>
  );
}
