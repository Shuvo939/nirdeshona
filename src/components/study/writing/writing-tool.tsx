"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { addMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { QuestionMd } from "@/components/content/question-md";
import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import { Eye, Library, ListChecks, LogIn, PenLine, Repeat, RotateCcw, Timer, TriangleAlert } from "@/components/icons";
import Link from "@/components/ui/link";
import { handOver, takeOver, useDraft } from "@/lib/browser/draft";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { toolText } from "@/lib/i18n/tools";
import type { Run } from "@/lib/study/run-rules";
import { cn, href } from "@/lib/utils";
import type { WritingProgress, WritingResult as Reply } from "@/lib/writing";
import type { BankQuestion } from "@/lib/writing/bank";
import { ANSWER_MAX, CREATIVE, enough, LEVELS, MARKS, minWords, QUESTION_MAX, words, type Feedback, type Part } from "@/lib/writing/rules";

import { useToolNav } from "../kit/nav";
import { NextSteps, ResultActions, Useful, type Step } from "../kit/result-actions";
import { field, TextBox } from "../kit/text-box";
import { useAsk, Waiting } from "../kit/wait";
import { writingExample } from "./examples";
import { ProgressCard } from "./progress";
import { WritingPdf, WritingResult, writingText } from "./result";
import { OwnMark } from "@/components/credits/own-line";
import { useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

const BankPicker = dynamic(() => import("./bank-picker").then((m) => m.BankPicker), { ssr: false });

type Draft = { from: "own" | "bank"; question: string; bank: BankQuestion | null; kind: "single" | "creative"; marks: number; level: string; answer: string; answers: string[]; parent: { id: string | null; feedback: Feedback } | null };
const EMPTY: Draft = { from: "own", question: "", bank: null, kind: "single", marks: 5, level: "", answer: "", answers: [], parent: null };

/** Minutes a careful student has for so many marks: about a minute and a half each. */
const minutesFor = (marks: number) => Math.max(3, Math.round(marks * 1.8));

/** A checked answer put back in the form to be improved. */
function toFix(run: Run<"writing">, bank: BankQuestion | null): Draft {
  const { question, parts, level } = run.input;
  const many = parts.length > 1;
  return {
    ...EMPTY,
    from: bank ? "bank" : "own",
    bank,
    question: bank ? "" : question,
    kind: many ? "creative" : "single",
    marks: parts[0].marks,
    level: level ?? "",
    answer: many ? "" : parts[0].answer,
    answers: many ? parts.map((p) => p.answer) : [],
    parent: { id: run.id === "example" ? null : run.id || null, feedback: run.result },
  };
}

/** The written-answer check: a question (own or the bank's), the answer (typed, spoken or photographed), and a criterion-by-criterion result. */
export function WritingTool({ L, lang, userId, credits, run, before, progress }: { L: Dict["study"]["writing"]; lang: Locale; userId: string | null; credits: ToolCredits | null; run: Run<"writing"> | null; before: Feedback | null; progress: WritingProgress | null }) {
  const S = toolText(lang);
  const T = S.writing;
  const n = (v: number) => formatNumber(v, lang);
  const router = useToolNav();
  const { value: d, change, reset, ready } = useDraft<Draft>("writing", userId, EMPTY);
  const { busy, ask, stop } = useAsk<Reply | { ok?: undefined; error: string }>("/api/study/writing");
  const [shown, setShown] = useState<{ run: Run<"writing">; before: Feedback | null } | null>(run ? { run, before } : null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [left, setLeft] = useState(credits?.left ?? 0);
  const [picking, setPicking] = useState(false);
  const [end, setEnd] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const bank = d.from === "bank" ? d.bank : null;
  const creative = bank ? bank.parts.length > 1 : d.kind === "creative";
  const shape = bank ? bank.parts : creative ? CREATIVE.map((c) => ({ ...c, question: "" })) : [{ label: "", question: "", marks: d.marks }];
  const parts: Part[] = shape.map((p, i) => ({ ...p, answer: creative ? (d.answers[i] ?? "") : d.answer }));
  const marks = parts.reduce((s, p) => s + p.marks, 0);
  const needs = creative ? 3 : minWords(marks);
  const setPart = (i: number, v: string) => (creative ? change({ answers: shape.map((_, k) => (k === i ? v : (d.answers[k] ?? ""))) }) : change({ answer: v }));

  // An answer written to Disha. One already begun here stays above it.
  const begun = useRef("");
  useEffect(() => {
    begun.current = d.answer;
  });
  useEffect(() => {
    const got = ready ? takeOver("writing") : null;
    // With its question (the writing studio of a course): it takes the place of what was there.
    if (got?.title && got.creative) change({ from: "own", kind: "creative", question: got.title.slice(0, QUESTION_MAX), answers: got.creative.map((a) => a.slice(0, ANSWER_MAX)), parent: null });
    else if (got?.title) change({ from: "own", kind: "single", question: got.title, answer: got.text.slice(0, ANSWER_MAX), ...(MARKS.some((m) => m === got.marks) ? { marks: got.marks } : {}), parent: null });
    else if (got) change({ kind: "single", answer: [begun.current.trim(), got.text].filter(Boolean).join("\n\n").slice(0, ANSWER_MAX) });
  }, [ready, change]);

  const goTop = () => window.setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);

  const own = useOwn("writing", !!userId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setNote(null);
    if (!bank && d.question.trim().length < 5) return setError(T.needQuestion);
    if (!enough(parts)) return setError(T.min.replace("{n}", n(needs)));
    if (!userId) return router.push(`/${lang}/login?next=${encodeURIComponent(href(lang, "/study/writing"))}`);
    setError(null);
    const question = bank ? bank.stem : d.question.trim();
    const r = await ask({ question, parts: parts.map(({ label, answer, marks: m }) => ({ label, answer, marks: m })), level: bank ? null : d.level || null, bankId: bank?.id ?? null, parentId: d.parent?.id ?? null, lang }, credits?.cost);
    if (r === "stopped") return setNote(S.stopped);
    if (r?.body.ok) {
      const { feedback, runId, remaining } = r.body;
      if (remaining !== null) setLeft(remaining);
      setShown({
        run: { id: runId ?? "", tool: "writing", title: question, input: { question, parts, level: d.level || null, bankId: bank?.id ?? null }, result: feedback, score: feedback.unmarked ? null : feedback.score, max: feedback.unmarked ? null : feedback.marks, parentId: d.parent?.id ?? null, shareKey: null, helpful: null, createdAt: new Date().toISOString() },
        before: d.parent?.feedback ?? null,
      });
      setEnd(null);
      reset();
      goTop();
      return;
    }
    const code = r?.body && "error" in r.body ? r.body.error : null;
    const key = (r?.status === 429 && code !== "quota" ? "slow" : code && code in T.errors ? code : "unavailable") as keyof typeof T.errors;
    if (key === "quota" && credits) setLeft((v) => Math.min(v, credits.cost - 1));
    setError(ownSay(lang, code) ?? T.errors[key]);
  }

  async function improve() {
    if (!shown) return;
    const id = shown.run.input.bankId;
    // The bank's question again, with its parts' own wording.
    const q = id
      ? await fetch(`/api/study/writing/bank?id=${id}`)
          .then((x) => (x.ok ? (x.json() as Promise<BankQuestion>) : null))
          .catch(() => null)
      : null;
    change(toFix(shown.run, q));
    setShown(null);
    goTop();
  }
  const fresh = () => {
    setShown(null);
    reset();
    if (run) router.replace(href(lang, "/study/writing"));
    goTop();
  };

  if (shown) {
    const { run: r } = shown;
    const example = r.id === "example";
    const steps: Step[] = [
      { icon: <PenLine className="size-4" />, label: T.fix, onClick: () => void improve() },
      ...(r.result.sample && !example
        ? [
            { icon: <ListChecks className="size-4" />, label: T.nextQuiz, href: href(lang, "/study/quiz-maker"), onClick: () => handOver("quiz", { text: r.result.sample, title: r.title }) },
            {
              icon: <Repeat className="size-4" />,
              label: T.nextCard,
              onClick: () =>
                void addMyCards([{ front: r.input.question.slice(0, 1500), back: r.result.sample.slice(0, 3000) }], "self")
                  .then((k) => toast(k ? S.quiz.inReview.replace("{n}", n(k)) : S.cards.failed))
                  .catch(() => toast(S.cards.failed)),
            },
          ]
        : []),
    ];
    return (
      <div ref={top} className="scroll-mt-20">
        {example && (
          <p className="mb-4 rounded-2xl bg-muted px-4 py-3 text-sm" data-example>
            {S.exampleNote}
          </p>
        )}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className="flex flex-col gap-4">
            <section className="rounded-3xl bg-card p-5 shadow-soft">
              <p className="text-sm text-muted-foreground">{T.question}</p>
              {r.input.bankId ? <QuestionMd className="mt-1 text-[0.95rem] leading-relaxed">{r.input.question}</QuestionMd> : <p className="mt-1 whitespace-pre-wrap font-semibold leading-relaxed">{r.input.question}</p>}
            </section>
            <WritingResult key={r.id} lang={lang} run={r} before={shown.before} />
            {!example && !run && <OwnMark of="/api/study/writing" lang={lang} />}
          </div>
          <div className="flex flex-col gap-4 lg:sticky lg:top-16">
            {example ? (
              <button type="button" onClick={fresh} className="h-12 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
                {S.exampleBack}
              </button>
            ) : (
              <>
                <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
                  <ResultActions lang={lang} runId={r.id || null} shareKey={r.shareKey} title={r.title} text={writingText(r, lang)} pdf={<WritingPdf run={r} lang={lang} />} />
                  {r.id ? <Useful key={r.id} lang={lang} runId={r.id} helpful={r.helpful} /> : <p className="text-xs text-muted-foreground">{S.result.notKept}</p>}
                </section>
                <NextSteps lang={lang} steps={steps} />
                <button type="button" onClick={fresh} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-muted px-6 text-sm font-semibold hover:bg-border/70">
                  <RotateCcw className="size-4" /> {T.fresh}
                </button>
                {progress && <ProgressCard lang={lang} data={progress} />}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const seg = (on: boolean) => cn("min-h-11 flex-1 rounded-xl px-3 text-sm font-semibold transition", on ? "bg-card shadow-soft" : "text-muted-foreground");
  return (
    <div ref={top} className="grid scroll-mt-20 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <section className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
          {d.parent && <p className="rounded-2xl bg-muted px-4 py-3 text-sm">{d.parent.feedback.unmarked ? T.fixingPlain : T.fixing.replace("{s}", n(d.parent.feedback.score)).replace("{m}", n(d.parent.feedback.marks))}</p>}
          <div role="group" aria-label={T.question} className="flex gap-1 rounded-2xl bg-muted p-1">
            <button type="button" aria-pressed={d.from === "own"} onClick={() => change({ from: "own" })} className={seg(d.from === "own")}>
              {T.own}
            </button>
            <button type="button" aria-pressed={d.from === "bank"} onClick={() => (change({ from: "bank" }), !d.bank && userId && setPicking(true))} className={seg(d.from === "bank")} data-from-bank>
              {T.bank}
            </button>
          </div>

          {d.from === "own" ? (
            <>
              <TextBox id="w-question" lang={lang} label={T.question} value={d.question} onChange={(question) => change({ question })} max={QUESTION_MAX} rows={creative ? 5 : 2} placeholder={creative ? T.creativeHint : T.questionHint} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
                <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
                  <span className="text-sm font-semibold">{T.type}</span>
                  <select value={d.kind} onChange={(e) => change({ kind: e.target.value as Draft["kind"] })} className={cn(field, "h-12 py-0")}>
                    <option value="single">{T.single}</option>
                    <option value="creative">{T.creative}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">{T.marks}</span>
                  <select value={creative ? 10 : d.marks} disabled={creative} onChange={(e) => change({ marks: Number(e.target.value) })} className={cn(field, "h-12 py-0 disabled:opacity-60")}>
                    {MARKS.map((m) => (
                      <option key={m} value={m}>
                        {n(m)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">{T.level}</span>
                  <select value={d.level} onChange={(e) => change({ level: e.target.value })} className={cn(field, "h-12 py-0")}>
                    <option value="">{T.anyLevel}</option>
                    {LEVELS.map((x) => (
                      <option key={x} value={x}>
                        {L.levels[x]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          ) : bank ? (
            <div className="rounded-2xl bg-muted/60 p-4">
              <QuestionMd className="text-[0.95rem] leading-relaxed">{bank.stem}</QuestionMd>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{T.marksN.replace("{n}", n(marks))}</span>
                <button type="button" onClick={() => setPicking(true)} className="h-10 rounded-full bg-card px-4 text-sm font-semibold shadow-soft">
                  {T.bankChange}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-muted/60 p-4">
              <p className="text-sm leading-relaxed">{T.bankHint}</p>
              {userId ? (
                <button type="button" onClick={() => setPicking(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
                  <Library className="size-4" /> {T.bankPick}
                </button>
              ) : (
                <Link href={`/${lang}/login?next=${encodeURIComponent(href(lang, "/study/writing"))}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
                  <LogIn className="size-4" /> {S.login}
                </Link>
              )}
            </div>
          )}
        </section>

        {(d.from === "own" || bank) && (
          <section className="flex flex-col gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
            <Clock lang={lang} end={end} minutes={minutesFor(marks)} onStart={setEnd} onStop={() => setEnd(null)} />
            {parts.map((p, i) => (
              <div key={i}>
                {p.question && <QuestionMd className="mb-2 text-[0.95rem] leading-relaxed">{p.question}</QuestionMd>}
                <TextBox
                id={`w-answer-${i}`}
                lang={lang}
                hand
                label={
                  creative ? (
                    <>
                      {T.answerPart.replace("{p}", p.label)} <span className="font-normal text-muted-foreground">({T.marksN.replace("{n}", n(p.marks))})</span>
                      
                    </>
                  ) : (
                    T.answer
                  )
                }
                aside={<span className="shrink-0 text-xs tabular-nums text-muted-foreground">{T.words.replace("{n}", n(words(p.answer)))}</span>}
                value={p.answer}
                onChange={(v) => setPart(i, v)}
                max={creative ? ANSWER_MAX / 4 : ANSWER_MAX}
                rows={creative ? [2, 3, 5, 7][i] : 9}
                placeholder={i === 0 ? T.answerHint : undefined}
                />
              </div>
            ))}
          </section>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        )}
        {note && (
          <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
            {note}
          </p>
        )}
        {busy ? (
          <Waiting lang={lang} what={T.checking} onStop={stop} />
        ) : (
          <div className="sticky bottom-[calc(var(--tab-bar,4.25rem)+env(safe-area-inset-bottom))] z-20 flex flex-col gap-2 rounded-3xl bg-card p-3 shadow-float sm:flex-row sm:items-center sm:gap-4 md:static md:shadow-soft">
            <button type="submit" disabled={!!credits && left < credits.cost && !own.goes(true)} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background disabled:opacity-50" data-check>
              {userId ? <PenLine className="size-4" /> : <LogIn className="size-4" />} {userId ? T.check : S.login}
            </button>
            {credits ? <CreditLine cost={credits.cost} left={left} renewsAt={credits.renewsAt} lang={lang} className="max-sm:justify-center" tool="writing" /> : !userId ? <p className="text-center text-xs text-muted-foreground sm:text-left">{S.loginNote}</p> : null}
          </div>
        )}
      </form>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-16">
        {progress && progress.points.length > 1 && <ProgressCard lang={lang} data={progress} />}
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="font-bold">{S.how}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{L.text}</p>
          <button
            type="button"
            onClick={() => {
              setShown({ run: writingExample(lang), before: null });
              goTop();
            }}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70"
            data-show-example
          >
            <Eye className="size-4" /> {S.example}
          </button>
        </section>
      </aside>

      {picking && (
        <BankPicker
          lang={lang}
          onClose={() => setPicking(false)}
          onPick={(q) => {
            change({ from: "bank", bank: q, answer: "", answers: [], parent: null });
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

/** Optional: write against the clock, as in the exam. It never stops the writing. */
function Clock({ lang, end, minutes, onStart, onStop }: { lang: Locale; end: number | null; minutes: number; onStart: (end: number) => void; onStop: () => void }) {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!end) return;
    const tick = () => setNow(Date.now());
    const t = window.setInterval(tick, 500);
    return () => window.clearInterval(t);
  }, [end]);
  if (!end)
    return (
      <button type="button" onClick={() => onStart(Date.now() + minutes * 60_000)} className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70">
        <Timer className="size-4" /> {T.timer}, {n(minutes)} {lang === "bn" ? "মিনিট" : "min"}
      </button>
    );
  const s = Math.max(0, Math.ceil((end - (now || end - minutes * 60_000)) / 1000));
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-2.5">
      <p className={cn("flex items-center gap-2 text-sm font-semibold tabular-nums", s <= 60 && "text-danger")} role={s === 0 ? "alert" : "timer"}>
        <Timer className="size-4 shrink-0" /> {s === 0 ? T.timeUp : `${n(Math.floor(s / 60))}:${n(s % 60).padStart(2, n(0))}`}
      </p>
      <button type="button" onClick={onStop} className="h-9 shrink-0 rounded-full px-3 text-sm font-semibold hover:bg-border/70">
        {T.timerOff}
      </button>
    </div>
  );
}
