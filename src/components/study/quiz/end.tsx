"use client";

import type { ReactNode } from "react";

import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { isRight, quizScore, rightAnswer, type QuizAnswer, type QuizQuestion } from "@/lib/quizmaker/rules";
import { cn } from "@/lib/utils";

import { optionsOf, Why } from "./player";

export const said = (q: QuizQuestion, a: QuizAnswer, lang: Locale) => (a?.pick !== undefined ? optionsOf(q, lang)[a.pick] : (a?.text ?? "")) || "—";

/** The score and every question missed, with its answer. Short answers in their own words wait here for their own verdict. */
export function QuizEnd({ lang, questions, answers, onJudge, children }: { lang: Locale; questions: QuizQuestion[]; answers: QuizAnswer[]; onJudge: (i: number, right: boolean) => void; children?: ReactNode }) {
  const T = toolText(lang).quiz;
  const n = (v: number) => formatNumber(v, lang);
  const score = quizScore(questions, answers);
  const pct = score / questions.length;
  const judge = questions.flatMap((q, i) => (isRight(q, answers[i]) === null ? [i] : []));
  const wrong = questions.flatMap((q, i) => (isRight(q, answers[i]) === false ? [i] : []));
  const small = "h-11 rounded-full px-5 text-sm font-semibold";
  return (
    <div className="flex flex-col gap-4" data-quiz-end>
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <p className="font-display text-4xl font-bold tabular-nums" data-quiz-score>
          {T.score.replace("{s}", n(score)).replace("{t}", n(questions.length))}
        </p>
        <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {questions.map((q, i) => {
            const r = isRight(q, answers[i]);
            return <span key={i} className={cn("flex-1", r ? "bg-success" : r === null ? "bg-warning" : "bg-danger/70")} />;
          })}
        </div>
        {judge.length === 0 && <p className="mt-4 text-[0.95rem] leading-relaxed">{pct >= 0.9 ? T.great : pct >= 0.5 ? T.good : T.low}</p>}
        {children && <div className="mt-4">{children}</div>}
      </section>

      {judge.map((i) => (
        <section key={i} className="rounded-3xl bg-card p-5 shadow-soft" data-judge>
          <p className="font-semibold leading-relaxed">{questions[i].stem}</p>
          <p className="mt-2 text-sm">
            <span className="text-muted-foreground">{T.yourAnswer}:</span> {said(questions[i], answers[i], lang)}
          </p>
          <p className="mt-1 text-sm">
            <span className="text-muted-foreground">{T.answerIs}:</span> <span className="font-semibold">{rightAnswer(questions[i], lang)}</span>
          </p>
          <p className="mt-3 text-sm">{T.judge}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => onJudge(i, true)} className={cn(small, "bg-success/15 text-success")}>
              {T.iWasRight}
            </button>
            <button type="button" onClick={() => onJudge(i, false)} className={cn(small, "bg-danger-soft text-danger")}>
              {T.iWasWrong}
            </button>
          </div>
        </section>
      ))}

      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-bold">{wrong.length ? T.wrongOnes : T.allRight}</h2>
        {wrong.length > 0 && (
          <ol className="mt-2 divide-y divide-border">
            {wrong.map((i) => (
              <li key={i} className="py-4" data-missed>
                <p className="font-semibold leading-relaxed">
                  {n(i + 1)}. {questions[i].stem}
                </p>
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">{T.yourAnswer}:</span> <span className="text-danger">{said(questions[i], answers[i], lang)}</span>
                </p>
                <Why lang={lang} q={questions[i]} answer />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
