"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CheckCircle2, Timer, XCircle } from "@/components/icons";
import { VoiceButton } from "@/components/ui/voice-button";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { isRight, rightAnswer, type QuizAnswer, type QuizQuestion } from "@/lib/quizmaker/rules";
import { cn } from "@/lib/utils";

import { field } from "../kit/text-box";

const LETTERS = { bn: ["ক", "খ", "গ", "ঘ"], en: ["A", "B", "C", "D"] };
/** Seconds for one question when playing against the clock. */
export const SECONDS = 45;

const btn = "h-12 rounded-full px-6 text-sm font-semibold disabled:opacity-50";

/** The options of a question as shown: a true/false one in the reader's language. */
export const optionsOf = (q: QuizQuestion, lang: Locale) => (q.kind === "tf" ? [toolText(lang).quiz.true, toolText(lang).quiz.false] : q.options);

/** One question on the screen at a time. `answers` may hold earlier ones: play goes on at the first that is missing. */
export function QuizPlayer({ lang, questions, answers, timed, instant, onAnswers }: { lang: Locale; questions: QuizQuestion[]; answers: QuizAnswer[]; timed: boolean; instant: boolean; onAnswers: (a: QuizAnswer[], done: boolean) => void }) {
  const T = toolText(lang).quiz;
  const n = (v: number) => formatNumber(v, lang);
  const [all, setAll] = useState<QuizAnswer[]>(() => questions.map((_, i) => answers[i] ?? null));
  const [i, setI] = useState(() => Math.max(0, questions.findIndex((_, k) => !answers[k])));
  const last = i === questions.length - 1;

  const set = (a: QuizAnswer) => {
    const next = all.map((x, k) => (k === i ? a : x));
    setAll(next);
    if (!last) onAnswers(next, false);
    return next;
  };
  const go = (now = all) => (last ? onAnswers(now.map((a) => a ?? {}), true) : setI(i + 1));

  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-player>
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-foreground transition-[width]" style={{ width: `${((i + 1) / questions.length) * 100}%` }} />
        </div>
        <p className="text-sm font-semibold tabular-nums">{T.of.replace("{i}", n(i + 1)).replace("{n}", n(questions.length))}</p>
      </div>
      <Question key={i} lang={lang} q={questions[i]} timed={timed} instant={instant} last={last} onSet={set} onNext={go} />
    </section>
  );
}

function Question({ lang, q, timed, instant, last, onSet, onNext }: { lang: Locale; q: QuizQuestion; timed: boolean; instant: boolean; last: boolean; onSet: (a: QuizAnswer) => QuizAnswer[]; onNext: (now?: QuizAnswer[]) => void }) {
  const T = toolText(lang).quiz;
  const [mine, setMine] = useState<QuizAnswer>(null);
  const [text, setText] = useState("");
  const [told, setTold] = useState(false);
  const [late, setLate] = useState(false);
  const choice = q.kind === "mcq" || q.kind === "tf";
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);

  const give = (a: QuizAnswer) => {
    setMine(a);
    const now = onSet(a);
    if (instant) setTold(true);
    else if (!choice || a?.pick === undefined) onNext(now);
  };
  const timeout = useRef(() => {});
  useEffect(() => {
    timeout.current = () => {
      setLate(true);
      give(choice ? (mine ?? {}) : text.trim() ? { text: text.trim() } : {});
      if (!instant && choice && mine) onNext();
    };
  });
  const onEnd = useCallback(() => timeout.current(), []);

  const right = told ? isRight(q, mine) : null;
  const waiting = told && right === null;
  return (
    <div className="mt-4">
      {timed && !told && <Countdown lang={lang} onEnd={onEnd} />}
      <h2 ref={head} tabIndex={-1} className="whitespace-pre-wrap text-lg font-semibold leading-relaxed outline-none">
        {q.stem}
      </h2>

      {choice ? (
        <div className={cn("mt-4 grid gap-2", q.kind === "tf" && "grid-cols-2")}>
          {optionsOf(q, lang).map((o, j) => {
            const picked = mine?.pick === j;
            const ok = told && j === q.correct;
            const bad = told && picked && !ok;
            return (
              <button
                key={j}
                type="button"
                disabled={told}
                aria-pressed={picked}
                onClick={() => give({ pick: j })}
                className={cn("flex min-h-13 items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[0.95rem] leading-snug", ok ? "border-success bg-success/10" : bad ? "border-danger bg-danger-soft" : picked ? "border-foreground bg-muted" : "border-border hover:bg-muted")}
              >
                {q.kind === "mcq" && <span className="font-semibold text-muted-foreground">{LETTERS[lang][j]}</span>}
                <span className="flex-1">{o}</span>
                {ok && <CheckCircle2 className="size-5 shrink-0 text-success" />}
                {bad && <XCircle className="size-5 shrink-0 text-danger" />}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!told && text.trim()) give({ text: text.trim() });
          }}
        >
          <div className="relative">
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} disabled={told} maxLength={300} aria-label={T.yourAnswer} placeholder={T.yourAnswer} className={cn(field, "pr-12")} />
            {!told && <VoiceButton onText={setText} submit={false} className="absolute right-1.5 top-1/2 -translate-y-1/2" />}
          </div>
          {!told && (
            <button disabled={!text.trim()} className={cn(btn, "mt-3 w-full bg-foreground text-background sm:w-auto")}>
              {instant ? T.check : last ? T.finish : T.next}
            </button>
          )}
        </form>
      )}

      {told && (
        <div className="mt-4" aria-live="polite" data-told={right === null ? "ask" : right ? "right" : "wrong"}>
          {waiting ? (
            <p className="font-semibold">{T.judge}</p>
          ) : (
            <p className={cn("flex items-center gap-2 font-semibold", right ? "text-success" : "text-danger")}>
              {right ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />} {right ? T.right : late ? T.timeout : T.wrong}
            </p>
          )}
          <Why lang={lang} q={q} answer={!choice} />
          {waiting && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => (setMine({ ...mine, self: true }), onSet({ ...mine, self: true }))} className={cn(btn, "bg-success/15 text-success")}>
                {T.iWasRight}
              </button>
              <button type="button" onClick={() => (setMine({ ...mine, self: false }), onSet({ ...mine, self: false }))} className={cn(btn, "bg-danger-soft text-danger")}>
                {T.iWasWrong}
              </button>
            </div>
          )}
          {/* A gap filled with a right word we didn't list is theirs to claim. */}
          {q.kind === "fill" && right === false && mine?.text && (
            <button type="button" onClick={() => (setMine({ ...mine, self: true }), onSet({ ...mine, self: true }))} className="mt-3 min-h-11 text-sm font-semibold underline underline-offset-4">
              {T.iWasRight}
            </button>
          )}
        </div>
      )}

      <div className="mt-5 flex justify-between gap-3">
        {!told && !mine ? (
          <button type="button" onClick={() => onNext(onSet({}))} className={cn(btn, "bg-muted hover:bg-border/70")}>
            {T.skip}
          </button>
        ) : null}
        {(told || (choice && mine)) && (
          <button type="button" autoFocus={told && !waiting} disabled={waiting} onClick={() => onNext()} className={cn(btn, "ml-auto bg-foreground text-background max-sm:flex-1")} data-next>
            {last ? T.finish : T.next}
          </button>
        )}
      </div>
    </div>
  );
}

/** The right answer (for typed ones), why, and the place in their text it comes from. */
export function Why({ lang, q, answer }: { lang: Locale; q: QuizQuestion; answer: boolean }) {
  const T = toolText(lang).quiz;
  return (
    <div className="mt-2 flex flex-col gap-2 text-sm leading-relaxed">
      {answer && (
        <p>
          <span className="text-muted-foreground">{T.answerIs}:</span> <span className="font-semibold">{rightAnswer(q, lang)}</span>
        </p>
      )}
      {q.explanation && <p>{q.explanation}</p>}
      {q.line && (
        <blockquote className="rounded-2xl bg-muted px-4 py-3">
          <span className="block text-xs text-muted-foreground">{T.fromText}</span>
          {q.line}
        </blockquote>
      )}
    </div>
  );
}

function Countdown({ lang, onEnd }: { lang: Locale; onEnd: () => void }) {
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    const end = Date.now() + SECONDS * 1000;
    const t = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(t);
        onEnd();
      }
    }, 250);
    return () => window.clearInterval(t);
  }, [onEnd]);
  return (
    <p role="timer" className={cn("mb-3 flex items-center gap-1.5 text-sm font-semibold tabular-nums text-muted-foreground", left <= 10 && "text-danger")}>
      <Timer className="size-4" /> {formatNumber(left, lang)}
    </p>
  );
}
