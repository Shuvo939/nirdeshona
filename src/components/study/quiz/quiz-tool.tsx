"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { addMyCards } from "@/app/actions/own-cards";
import { editMyQuiz, saveMyAnswers } from "@/app/actions/study-runs";
import { toast } from "@/components/community/toast";
import { CreditLine } from "@/components/credits/credit-line";
import { openSathi } from "@/components/help/open-sathi";
import { Eye, ListChecks, LogIn, Play, Repeat, RotateCcw, Sparkles, Timer, TriangleAlert, Zap } from "@/components/icons";
import { VoiceButton } from "@/components/ui/voice-button";
import { takeOver, useDraft } from "@/lib/browser/draft";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { QuizResult as Reply } from "@/lib/quizmaker";
import { AVOID_MAX, COUNTS, HARDNESS, isRight, QUIZ_TYPES, rightAnswer, TEXT_MAX, TEXT_MIN_WORDS, words, type Hardness, type QuizAnswer, type QuizQuestion, type QuizType } from "@/lib/quizmaker/rules";
import { runTitle, type Run } from "@/lib/study/run-rules";
import { cn, href } from "@/lib/utils";

import { useToolNav } from "../kit/nav";
import { NextSteps, ResultActions, Useful } from "../kit/result-actions";
import { SourceBar } from "../kit/source-bar";
import { field } from "../kit/text-box";
import { useAsk, Waiting } from "../kit/wait";
import { QuizEditor } from "./edit";
import { QuizEnd } from "./end";
import { quizExample } from "./example";
import { optionsOf, QuizPlayer, SECONDS } from "./player";
import { OwnMark } from "@/components/credits/own-line";
import { useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

type Draft = { text: string; title: string; type: QuizType; hardness: Hardness; count: number };
const EMPTY: Draft = { text: "", title: "", type: "mixed", hardness: "medium", count: 5 };
type Quiz = { id: string | null; title: string; text: string; type: QuizType; hardness: Hardness; count: number; questions: QuizQuestion[]; answers: QuizAnswer[]; done: boolean; shareKey: string | null; helpful: boolean | null; example?: boolean };

const fromRun = (r: Run<"quiz">): Quiz => ({ id: r.id, title: r.title, ...r.input, questions: r.result.questions, answers: r.result.answers ?? [], done: r.score !== null, shareKey: r.shareKey, helpful: r.helpful });

/** A quiz from their own text: bring the text, choose the kind, play it question by question, then work on what was missed. */
export function QuizTool({ lang, text: about, userId, credits, run }: { lang: Locale; text: string; userId: string | null; credits: { left: number; renewsAt: string | null; costs: Record<number, number> } | null; run: Run<"quiz"> | null }) {
  const S = toolText(lang);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, lang);
  const router = useToolNav();
  const path = href(lang, "/study/quiz-maker");
  const { value: d, change, ready } = useDraft<Draft>("quiz", userId, EMPTY);
  const { busy, ask, stop } = useAsk<Reply | { ok?: undefined; error: string }>("/api/study/quiz-maker");
  const [quiz, setQuiz] = useState<Quiz | null>(run && fromRun(run));
  // What is being played: the whole quiz, or only the questions missed (which changes no score).
  const [play, setPlay] = useState<{ idx: number[]; answers: QuizAnswer[]; whole: boolean; done: boolean; n: number } | null>(run && run.score !== null ? { idx: run.result.questions.map((_, i) => i), answers: run.result.answers ?? [], whole: true, done: true, n: 0 } : null);
  const [timed, setTimed] = useState(false);
  const [instant, setInstant] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [left, setLeft] = useState(credits?.left ?? 0);
  const top = useRef<HTMLDivElement>(null);
  const spoken = useRef("");
  const cost = credits?.costs[d.count] ?? 0;
  const count = words(d.text);

  // A text sent here by another tool.
  useEffect(() => {
    if (!ready) return;
    const got = takeOver("quiz");
    if (got) change({ text: got.text.slice(0, TEXT_MAX), title: got.title ?? "" });
  }, [ready, change]);

  const goTop = () => window.setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);

  const own = useOwn("quizmaker", !!userId);

  async function make(from: Draft, avoid: string[] = [], parentId: string | null = null) {
    if (busy) return;
    setError(null);
    setNote(null);
    const r = await ask({ text: from.text, title: from.title || undefined, count: from.count, type: from.type, hardness: from.hardness, avoid: avoid.map((q) => q.slice(0, 1200)).slice(-AVOID_MAX), parentId, lang }, credits?.costs[from.count]);
    if (r === "stopped") return setNote(S.stopped);
    if (r?.body.ok) {
      if (r.body.remaining !== null) setLeft(r.body.remaining);
      setQuiz({ ...from, id: r.body.runId, title: from.title || runTitle(from.text), questions: r.body.questions, answers: [], done: false, shareKey: null, helpful: null });
      setPlay(null);
      goTop();
      return;
    }
    const code = r?.body && "error" in r.body ? r.body.error : null;
    const key = (r?.status === 429 && code !== "quota" ? "slow" : code && code in T.errors ? code : "unavailable") as keyof typeof T.errors;
    if (key === "quota") setLeft((v) => Math.min(v, (credits?.costs[from.count] ?? 1) - 1));
    setError(ownSay(lang, code) ?? T.errors[key]);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!userId) return router.push(`/${lang}/login?next=${encodeURIComponent(path)}`);
    if (count < TEXT_MIN_WORDS) return setError(T.min.replace("{n}", n(TEXT_MIN_WORDS - count)));
    void make(d);
  }

  const put = (text: string, title?: string) => {
    const whole = d.text.trim() ? `${d.text.trimEnd()}\n${text}` : text;
    if (whole.length > TEXT_MAX) toast(T.max);
    change({ text: whole.slice(0, TEXT_MAX), title: d.title || title || "" });
  };
  const fresh = () => {
    setQuiz(null);
    setPlay(null);
    if (quiz && !quiz.example) change({ text: "", title: "" });
    if (run) router.replace(path);
    goTop();
  };
  const start = (idx: number[], answers: QuizAnswer[], whole: boolean) => {
    setPlay({ idx, answers, whole, done: false, n: (play?.n ?? 0) + 1 });
    goTop();
  };
  const store = (answers: QuizAnswer[], done: boolean) => {
    if (!quiz) return;
    setQuiz({ ...quiz, answers, done: quiz.done || done });
    if (quiz.id) void saveMyAnswers(quiz.id, answers, done).catch(() => {});
  };

  if (!quiz)
    return (
      <div ref={top} className="grid scroll-mt-20 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
            <div className="flex items-end justify-between gap-2">
              <label htmlFor="q-text" className="text-sm font-semibold">
                {T.material}
              </label>
              <span className="text-xs tabular-nums text-muted-foreground">{T.words.replace("{n}", n(count))}</span>
            </div>
            <textarea id="q-text" value={d.text} onChange={(e) => change({ text: e.target.value })} maxLength={TEXT_MAX} rows={8} placeholder={T.materialHint} className={cn(field, "resize-y")} />
            <div className="flex flex-wrap items-center gap-1.5">
              <SourceBar lang={lang} signedIn={!!userId} max={TEXT_MAX} onText={put} />
              <VoiceButton label={S.voice} submit={false} className="bg-muted" onStart={() => (spoken.current = d.text)} onText={(t) => change({ text: (spoken.current.trim() ? `${spoken.current.trimEnd()} ${t}` : t).slice(0, TEXT_MAX) })} />
              {d.text && (
                <button type="button" onClick={() => change({ text: "", title: "" })} className="ml-auto h-9 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-muted">
                  {S.clear}
                </button>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
            <Choice label={T.kind} value={d.type} options={QUIZ_TYPES.map((k) => [k, T.kinds[k]])} onChange={(type) => change({ type })} />
            <Choice label={T.hard} value={d.hardness} options={HARDNESS.map((k) => [k, T.hards[k]])} onChange={(hardness) => change({ hardness })} />
            <Choice label={T.count} value={d.count} options={COUNTS.map((k) => [k, T.countN.replace("{n}", n(k))])} onChange={(c) => change({ count: c })} />
          </section>

          <Say error={error} note={note} />
          {busy ? (
            <Waiting lang={lang} what={T.making} onStop={stop} />
          ) : (
            <div className="sticky bottom-[calc(var(--tab-bar,4.25rem)+env(safe-area-inset-bottom))] z-20 flex flex-col gap-2 rounded-3xl bg-card p-3 shadow-float sm:flex-row sm:items-center sm:gap-4 md:static md:shadow-soft">
              <button type="submit" disabled={!!credits && left < cost && !own.goes(true)} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background disabled:opacity-50" data-make>
                {userId ? <ListChecks className="size-4" /> : <LogIn className="size-4" />} {userId ? T.make : S.login}
              </button>
              {credits ? <CreditLine cost={cost} left={left} renewsAt={credits.renewsAt} lang={lang} className="max-sm:justify-center" tool="quizmaker" /> : !userId ? <p className="text-center text-xs text-muted-foreground sm:text-left">{S.loginNote}</p> : null}
            </div>
          )}
        </form>
        <aside className="rounded-3xl bg-card p-5 shadow-soft lg:sticky lg:top-16">
          <h2 className="font-bold">{S.how}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{about}</p>
          <button
            type="button"
            onClick={() => {
              const x = quizExample(lang);
              setQuiz({ ...EMPTY, id: null, ...x, count: x.questions.length, answers: [], done: false, shareKey: null, helpful: null, example: true });
              goTop();
            }}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70"
            data-show-example
          >
            <Eye className="size-4" /> {S.example}
          </button>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{T.note}</p>
        </aside>
      </div>
    );

  const every = quiz.questions.map((_, i) => i);
  const started = !quiz.done && quiz.answers.some(Boolean) && quiz.answers.some((a) => !a);
  const playing = play && !play.done;
  const title = (
    <div className="mb-4">
      <h2 className="line-clamp-2 text-lg font-bold leading-snug">{quiz.title}</h2>
      {quiz.example && (
        <p className="mt-3 rounded-2xl bg-muted px-4 py-3 text-sm" data-example>
          {S.exampleNote}
        </p>
      )}
    </div>
  );

  if (playing) {
    const qs = play.idx.map((i) => quiz.questions[i]);
    return (
      <div ref={top} className="mx-auto max-w-2xl scroll-mt-20">
        {title}
        <QuizPlayer
          key={play.n}
          lang={lang}
          questions={qs}
          answers={play.answers}
          timed={timed}
          instant={instant}
          onAnswers={(a, done) => {
            if (play.whole) store(a, done);
            if (done) {
              setPlay({ ...play, answers: a, done: true });
              goTop();
            }
          }}
        />
      </div>
    );
  }

  if (play?.done) {
    const qs = play.idx.map((i) => quiz.questions[i]);
    const missed = play.idx.filter((_, k) => isRight(qs[k], play.answers[k] ?? null) === false);
    const steps = [
      ...(missed.length ? [{ icon: <RotateCcw className="size-4" />, label: T.retryWrong, onClick: () => start(missed, [], false) }] : []),
      ...(missed.length && userId && !quiz.example
        ? [
            {
              icon: <Repeat className="size-4" />,
              label: T.toReview,
              onClick: () =>
                void addMyCards(missed.map((i) => cardOf(quiz.questions[i], lang)), "quiz")
                  .then((k) => toast(k ? T.inReview.replace("{n}", n(k)) : S.cards.failed))
                  .catch(() => toast(S.cards.failed)),
            },
          ]
        : []),
      ...(quiz.example || !quiz.text ? [] : [{ icon: <Sparkles className="size-4" />, label: T.more, onClick: () => void make({ ...quiz, count: COUNTS.includes(quiz.count as 5) ? quiz.count : 5 }, quiz.questions.map((q) => q.stem), quiz.id) }]),
      { icon: <Play className="size-4" />, label: T.retryAll, onClick: () => start(every, [], true) },
    ];
    return (
      <div ref={top} className="scroll-mt-20">
        {title}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <QuizEnd
            lang={lang}
            questions={qs}
            answers={play.answers}
            onJudge={(i, self) => {
              const answers = play.answers.map((a, k) => (k === i ? { ...a, self } : a));
              setPlay({ ...play, answers });
              if (play.whole) store(answers, true);
            }}
          />
          <div className="flex flex-col gap-4 lg:sticky lg:top-16">
            {busy ? <Waiting lang={lang} what={T.making} onStop={stop} /> : <NextSteps lang={lang} steps={steps} />}
            <Say error={error} note={note} />
            {!quiz.example && !run && <OwnMark of="/api/study/quiz-maker" lang={lang} />}
            {!quiz.example && (
              <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
                <ResultActions lang={lang} quiz runId={quiz.id} shareKey={quiz.shareKey} title={quiz.title} text={quizText(quiz.questions, lang)} pdf={<QuizPdf lang={lang} title={quiz.title} questions={quiz.questions} />} />
                {quiz.id ? <Useful key={quiz.id} lang={lang} runId={quiz.id} helpful={quiz.helpful} /> : <p className="text-xs text-muted-foreground">{S.result.notKept}</p>}
                {missed.length > 0 && (
                  <button type="button" onClick={() => openSathi({ question: missed.slice(0, 3).map((i) => quiz.questions[i].stem).join("\n"), draft: true })} className="self-start text-sm font-semibold underline underline-offset-4">
                    {T.askDisha}
                  </button>
                )}
              </section>
            )}
            <button type="button" onClick={fresh} className="h-12 rounded-full bg-muted px-6 text-sm font-semibold hover:bg-border/70">
              {quiz.example ? S.exampleBack : T.fresh}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggle = (on: boolean) => cn("inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold", on ? "bg-foreground text-background" : "bg-muted hover:bg-border/70");
  return (
    <div ref={top} className="mx-auto max-w-2xl scroll-mt-20">
      {title}
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-ready>
        <p className="font-display text-2xl font-bold">{T.ready.replace("{n}", n(quiz.questions.length))}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" aria-pressed={instant} onClick={() => setInstant(!instant)} className={toggle(instant)}>
            <Zap className="size-4" /> {instant ? T.instant : T.atEnd}
          </button>
          <button type="button" aria-pressed={timed} onClick={() => setTimed(!timed)} className={toggle(timed)}>
            <Timer className="size-4" /> {timed ? T.timedHint.replace("{n}", n(SECONDS)) : T.timed}
          </button>
        </div>
        <button type="button" onClick={() => start(every, started ? quiz.answers : [], true)} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background sm:w-auto" data-start>
          <Play className="size-4" /> {started ? T.resume : T.start}
        </button>
      </section>
      {!quiz.example && (
        <div className="mt-4 flex flex-col gap-4">
          <QuizEditor
            lang={lang}
            questions={quiz.questions}
            onChange={(questions) => {
              const old = quiz;
              setQuiz({ ...quiz, questions, answers: [], shareKey: null });
              if (quiz.id)
                void editMyQuiz(quiz.id, questions)
                  .catch(() => false)
                  .then((ok) => ok || (setQuiz(old), toast(S.history.failed)));
            }}
          />
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <ResultActions lang={lang} quiz runId={quiz.id} shareKey={quiz.shareKey} title={quiz.title} text={quizText(quiz.questions, lang)} pdf={<QuizPdf lang={lang} title={quiz.title} questions={quiz.questions} />} />
            {!quiz.id && <p className="mt-3 text-xs text-muted-foreground">{S.result.notKept}</p>}
          </section>
        </div>
      )}
      <button type="button" onClick={fresh} className="mt-4 h-11 rounded-full px-5 text-sm font-semibold text-muted-foreground hover:bg-muted">
        {quiz.example ? S.exampleBack : T.fresh}
      </button>
    </div>
  );
}

const cardOf = (q: QuizQuestion, lang: Locale) => ({ front: q.stem, back: [rightAnswer(q, lang), q.explanation].filter(Boolean).join("\n\n") });

function Say({ error, note }: { error: string | null; note: string | null }) {
  if (error)
    return (
      <p role="alert" className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
      </p>
    );
  return note ? (
    <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
      {note}
    </p>
  ) : null;
}

function Choice<V extends string | number>({ label, value, options, onChange }: { label: string; value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, name]) => (
          <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} className={cn("min-h-11 rounded-full px-4 text-sm font-semibold", v === value ? "bg-foreground text-background" : "bg-muted hover:bg-border/70")}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

const LETTERS = { bn: ["ক", "খ", "গ", "ঘ"], en: ["A", "B", "C", "D"] };
function quizText(qs: QuizQuestion[], lang: Locale): string {
  const n = (v: number) => formatNumber(v, lang);
  return [
    ...qs.map((q, i) => [`${n(i + 1)}. ${q.stem}`, ...optionsOf(q, lang).map((o, j) => (q.kind === "tf" ? o : `${LETTERS[lang][j]}. ${o}`))].join("\n")),
    `${toolText(lang).quiz.answerIs}\n${qs.map((q, i) => `${n(i + 1)}. ${rightAnswer(q, lang)}`).join("\n")}`,
  ].join("\n\n");
}
/** The questions on the first pages, the answers after them. */
function QuizPdf({ lang, title, questions }: { lang: Locale; title: string; questions: QuizQuestion[] }) {
  const T = toolText(lang).quiz;
  const n = (v: number) => formatNumber(v, lang);
  return (
    <>
      <h1 style={{ fontSize: "14pt", fontWeight: 700 }}>{title}</h1>
      {questions.map((q, i) => (
        <div key={i} style={{ marginTop: "8pt", breakInside: "avoid" }}>
          <p style={{ fontWeight: 600 }}>
            {n(i + 1)}. {q.stem}
          </p>
          {optionsOf(q, lang).map((o, j) => (
            <p key={j} style={{ paddingLeft: "14pt" }}>
              {q.kind === "tf" ? o : `${LETTERS[lang][j]}. ${o}`}
            </p>
          ))}
        </div>
      ))}
      <h2 style={{ fontSize: "12pt", fontWeight: 700, marginTop: "14pt", breakBefore: "page" }}>{T.answerIs}</h2>
      {questions.map((q, i) => (
        <p key={i} style={{ marginTop: "3pt" }}>
          {n(i + 1)}. <b>{rightAnswer(q, lang)}</b> {q.explanation}
        </p>
      ))}
    </>
  );
}
