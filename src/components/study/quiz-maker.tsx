"use client";

import { CheckCircle2, ListChecks, RotateCcw, XCircle } from "@/components/icons";
import { useState, type FormEvent } from "react";

import { CreditLine } from "@/components/credits/credit-line";
import type { Dict } from "@/lib/i18n/dict";
import { formatNumber } from "@/lib/i18n/config";
import { COUNTS, TEXT_MAX, TEXT_MIN_WORDS, words, type QuizQuestion } from "@/lib/quizmaker/rules";
import { cn } from "@/lib/utils";

type L = Dict["study"]["quizMaker"];
type Result = { ok: true; questions: QuizQuestion[]; remaining: number | null } | { ok: false; error: keyof L["errors"] };

const field = "w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-[0.95rem] outline-none focus:border-foreground";
const LETTERS = { bn: ["ক", "খ", "গ", "ঘ"], en: ["A", "B", "C", "D"] };

/** Study text in, a practice MCQ quiz out, answered and checked in the browser (lib/quizmaker). Nothing is stored. */
export function QuizMaker({ L, lang, credits }: { L: L; lang: "bn" | "en"; credits: { left: number; renewsAt: string | null; costs: Record<number, number> } }) {
  const [text, setText] = useState("");
  const [count, setCount] = useState<number>(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [checked, setChecked] = useState(false);
  const [remaining, setRemaining] = useState(credits.left);
  const cost = credits.costs[count];

  const n = words(text);
  const num = (x: number) => formatNumber(x, lang);

  async function make(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (n < TEXT_MIN_WORDS) return setError(L.minWords.replace("{n}", num(TEXT_MIN_WORDS)));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/study/quiz-maker", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, count, lang }) });
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Result | { error: string };
      if ("ok" in r && r.ok) {
        setQuiz(r.questions);
        setPicked(r.questions.map(() => null));
        setChecked(false);
        if (r.remaining !== null) setRemaining(r.remaining);
        window.setTimeout(() => document.getElementById("quiz-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining((v) => Math.min(v, cost - 1));
        setError(L.errors[code]);
      }
    } catch {
      setError(L.errors.unavailable);
    } finally {
      setBusy(false);
    }
  }

  const answered = picked.every((p) => p !== null);
  const score = quiz ? quiz.filter((q, i) => picked[i] === q.correct).length : 0;

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={make} className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-2 text-sm font-semibold">
            {L.material}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">{L.words.replace("{n}", num(n))}</span>
          </span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={TEXT_MAX} rows={9} required placeholder={L.materialHint} className={cn(field, "resize-y")} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">{L.count}</span>
          <div className="flex gap-2">
            {COUNTS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCount(c)}
                aria-pressed={count === c}
                className={cn("h-9 rounded-full border px-4 text-sm font-semibold", count === c ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}
              >
                {L.countN.replace("{n}", num(c))}
              </button>
            ))}
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || remaining < cost} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50">
            <ListChecks className="size-4" /> {busy ? L.working : L.make}
          </button>
          <CreditLine cost={cost} left={remaining} renewsAt={credits.renewsAt} lang={lang} />
        </div>
        <p className="text-xs text-muted-foreground">{L.note}</p>
      </form>

      {quiz && (
        <section id="quiz-result" className="flex scroll-mt-24 flex-col gap-4">
          {checked && (
            <div className="rounded-3xl bg-card p-5 text-center shadow-soft">
              <p className="text-2xl font-bold tabular-nums">{L.score.replace("{s}", num(score)).replace("{t}", num(quiz.length))}</p>
            </div>
          )}
          {quiz.map((q, i) => (
            <div key={i} className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <p className="font-semibold leading-relaxed">
                {num(i + 1)}. {q.stem}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, j) => {
                  const mine = picked[i] === j;
                  const right = checked && j === q.correct;
                  const wrong = checked && mine && j !== q.correct;
                  return (
                    <button
                      key={j}
                      type="button"
                      disabled={checked}
                      onClick={() => setPicked((p) => p.map((x, k) => (k === i ? j : x)))}
                      className={cn(
                        "flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-left text-sm",
                        right ? "border-success text-success" : wrong ? "border-danger text-danger" : mine ? "border-foreground bg-muted" : "border-border hover:bg-muted",
                      )}
                    >
                      <span className="font-semibold">{LETTERS[lang][j]}.</span>
                      <span className="flex-1">{o}</span>
                      {right && <CheckCircle2 className="size-4 shrink-0" />}
                      {wrong && <XCircle className="size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {checked && (
                <p className="mt-3 rounded-2xl bg-muted/60 px-3 py-2 text-sm">
                  <span className="font-semibold">{L.why}:</span> {q.explanation}
                </p>
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            {!checked ? (
              <button type="button" disabled={!answered} onClick={() => setChecked(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50">
                <CheckCircle2 className="size-4" /> {answered ? L.check : L.answerAll}
              </button>
            ) : (
              <button type="button" onClick={() => { setPicked(quiz.map(() => null)); setChecked(false); }} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
                <RotateCcw className="size-4" /> {L.again}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
