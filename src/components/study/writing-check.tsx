"use client";

import { CheckCircle2, ListChecks, PenLine, RotateCcw, TrendingUp } from "@/components/icons";
import { useState, type FormEvent } from "react";

import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import type { Dict } from "@/lib/i18n/dict";
import { formatNumber } from "@/lib/i18n/config";
import { ANSWER_MAX, ANSWER_MIN_WORDS, LEVELS, MARKS, QUESTION_MAX, words, type Feedback } from "@/lib/writing/rules";
import { cn } from "@/lib/utils";

type L = Dict["study"]["writing"];
type Result = ({ ok: true; remaining: number | null } & Feedback) | { ok: false; error: keyof L["errors"] };

const field = "w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-[0.95rem] outline-none focus:border-foreground";

/** Question + answer in, examiner-style practice feedback out (lib/writing). Nothing is stored. */
export function WritingCheck({ L, lang, credits }: { L: L; lang: "bn" | "en"; credits: ToolCredits }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [marks, setMarks] = useState<number>(10);
  const [level, setLevel] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [remaining, setRemaining] = useState(credits.left);

  const n = words(answer);
  const num = (x: number) => formatNumber(x, lang);
  const out = remaining < credits.cost;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (n < ANSWER_MIN_WORDS) return setError(L.minWords.replace("{n}", num(ANSWER_MIN_WORDS)));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/study/writing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, answer, marks, level: level || null, lang }),
      });
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Result | { error: string };
      if ("ok" in r && r.ok) {
        setFb(r);
        if (r.remaining !== null) setRemaining(r.remaining);
        window.setTimeout(() => document.getElementById("writing-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining((v) => Math.min(v, credits.cost - 1));
        setError(L.errors[code]);
      }
    } catch {
      setError(L.errors.unavailable);
    } finally {
      setBusy(false);
    }
  }

  const pct = fb ? fb.score / fb.marks : 0;

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">{L.question}</span>
          <textarea value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={QUESTION_MAX} rows={2} required placeholder={L.questionHint} className={cn(field, "resize-y")} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{L.marks}</span>
            <select value={marks} onChange={(e) => setMarks(Number(e.target.value))} className={cn(field, "h-11 py-0")}>
              {MARKS.map((m) => (
                <option key={m} value={m}>
                  {num(m)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{L.level}</span>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className={cn(field, "h-11 py-0")}>
              <option value="">{L.anyLevel}</option>
              {LEVELS.map((x) => (
                <option key={x} value={x}>
                  {L.levels[x]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-2 text-sm font-semibold">
            {L.answer}
            <span className={cn("text-xs font-normal", n > 0 && n < ANSWER_MIN_WORDS ? "text-danger" : "text-muted-foreground")}>{L.words.replace("{n}", num(n))}</span>
          </span>
          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={ANSWER_MAX} rows={10} required placeholder={L.answerHint} className={cn(field, "resize-y leading-relaxed")} />
        </label>
        {error && <p className="rounded-2xl bg-muted px-4 py-3 text-sm" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy || out || question.trim().length < 5 || !answer.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-60"
          >
            <PenLine className="size-4" /> {busy ? L.checking : L.check}
          </button>
          <CreditLine cost={credits.cost} left={remaining} renewsAt={credits.renewsAt} lang={lang} />
        </div>
      </form>

      {fb && (
        <section id="writing-result" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-center gap-4">
            <div
              className={cn(
                "grid size-20 shrink-0 place-items-center rounded-full border-4 text-center",
                pct >= 0.7 ? "border-success" : pct >= 0.4 ? "border-warning" : "border-danger",
              )}
            >
              <span className="text-xl font-bold leading-none">
                {num(fb.score)}
                <span className="block text-xs font-medium text-muted-foreground">/ {num(fb.marks)}</span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground">{L.score}</p>
              <p className="mt-1 text-[0.95rem] leading-relaxed">{fb.verdict}</p>
            </div>
          </div>
          {[
            { title: L.strengths, items: fb.strengths, Icon: CheckCircle2 },
            { title: L.improve, items: fb.improve, Icon: TrendingUp },
            { title: L.points, items: fb.points, Icon: ListChecks },
          ]
            .filter((b) => b.items.length)
            .map(({ title, items, Icon }) => (
              <div key={title} className="mt-5">
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <Icon className="size-4" /> {title}
                </h3>
                <ul className="mt-2 flex flex-col gap-1.5 pl-6 text-[0.95rem] leading-relaxed [&>li]:list-disc">
                  {items.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">{L.note}</p>
            <button
              type="button"
              onClick={() => {
                setFb(null);
                setAnswer("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"
            >
              <RotateCcw className="size-4" /> {L.again}
            </button>
          </div>
        </section>
      )}
      {!fb && <p className="text-xs text-muted-foreground">{L.note}</p>}
    </div>
  );
}
