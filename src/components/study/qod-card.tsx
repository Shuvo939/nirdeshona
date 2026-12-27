"use client";

import { CheckCircle2, Sparkles, XCircle } from "@/components/icons";
import { useState } from "react";
import ReactMarkdown from "react-markdown";

import { InlineText } from "@/components/content/math";
import { MATH_PARTS, MD_MATH } from "@/components/content/md-math";
import { optionLetter } from "@/lib/exam/labels";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Q = { id: string; stem: string; language?: string; options: { id: string; text: string }[]; subject: string | null };
type Check = { correct: boolean; correctOptionIds: string[]; explanation: string | null; added?: boolean };
type Labels = { qod: string; qodText: string; qodCheck: string; qodRight: string; qodWrong: string; qodAdded: string };


/** Today's question: pick one option, the server checks it. Guests too. */
export function QodCard({ q, locale, labels: L, notOpen, className }: { q: Q; locale: Locale; labels: Labels; notOpen: string; className?: string }) {
  const [pick, setPick] = useState<string | null>(null);
  const [res, setRes] = useState<Check | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    if (!pick || busy || res) return;
    setBusy(true);
    setError(null);
    const r = await fetch("/api/study/qod", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: q.id, optionIds: [pick] }),
    }).catch(() => null);
    const data = r?.ok ? ((await r.json()) as Check) : null;
    setBusy(false);
    if (!data) setError(notOpen);
    else setRes(data);
  }

  return (
    <section className={cn("rounded-3xl bg-card p-6 shadow-soft sm:p-8", className)}>
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Sparkles className="size-4 text-accent" /> {L.qod}
        {q.subject && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{q.subject}</span>}
      </div>
      <div className="prose-nd mt-3 text-lg font-medium">
        <ReactMarkdown remarkPlugins={MD_MATH} components={MATH_PARTS}>{q.stem}</ReactMarkdown>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {q.options.map((o, k) => {
          const right = res?.correctOptionIds.includes(o.id);
          const wrongPick = res && pick === o.id && !right;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={!!res}
                onClick={() => setPick(o.id)}
                aria-pressed={pick === o.id}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition",
                  !res && pick === o.id ? "border-foreground bg-muted" : "border-border hover:bg-muted",
                  right && "border-success bg-success/10",
                  wrongPick && "border-danger bg-danger-soft",
                )}
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-background text-xs font-bold">{optionLetter(k, q.language, locale)}</span>
                <span className="min-w-0 flex-1"><InlineText text={o.text} /></span>
              </button>
            </li>
          );
        })}
      </ul>
      {!res && (
        <button
          type="button"
          onClick={check}
          disabled={!pick || busy}
          className="mt-4 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-40"
        >
          {L.qodCheck}
        </button>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {res && (
        <div className="mt-4 rounded-2xl bg-muted p-4 text-sm">
          <p className={cn("flex items-center gap-2 font-semibold", res.correct ? "text-success" : "text-danger")}>
            {res.correct ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {res.correct ? L.qodRight : L.qodWrong}
          </p>
          {res.explanation && (
            <div className="prose-nd mt-2">
              <ReactMarkdown remarkPlugins={MD_MATH} components={MATH_PARTS}>{res.explanation}</ReactMarkdown>
            </div>
          )}
          {res.added && <p className="mt-2 text-xs text-muted-foreground">{L.qodAdded}</p>}
        </div>
      )}
    </section>
  );
}
