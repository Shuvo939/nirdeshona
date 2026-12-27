"use client";

import { useState } from "react";

import { Play } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { QuizAnswer, QuizQuestion } from "@/lib/quizmaker/rules";

import { QuizEnd } from "./end";
import { QuizPlayer } from "./player";

/** A quiz someone was sent: play it, see the score; nothing is kept. */
export function Challenge({ lang, questions, text }: { lang: Locale; questions: QuizQuestion[]; text: string }) {
  const T = toolText(lang);
  const [on, setOn] = useState(false);
  const [done, setDone] = useState<QuizAnswer[] | null>(null);
  if (done)
    return (
      <QuizEnd lang={lang} questions={questions} answers={done} onJudge={(i, self) => setDone(done.map((a, k) => (k === i ? { ...a, self } : a)))}>
        <button type="button" onClick={() => setDone(null)} className="h-11 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70">
          {T.quiz.retryAll}
        </button>
        <p className="mt-3 text-xs text-muted-foreground">{T.shared.noPoints}</p>
      </QuizEnd>
    );
  if (on) return <QuizPlayer lang={lang} questions={questions} answers={[]} timed={false} instant onAnswers={(a, end) => end && setDone(a)} />;
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <p className="leading-relaxed">{text}</p>
      <button type="button" onClick={() => setOn(true)} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background" data-start>
        <Play className="size-4" /> {T.quiz.start}
      </button>
    </section>
  );
}
