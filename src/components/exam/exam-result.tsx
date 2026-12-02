import { CheckCircle2, CircleDashed, Hourglass, XCircle } from "lucide-react";
import type { ReactNode } from "react";

import type { getAttemptView } from "@/lib/exam/view";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

type View = NonNullable<Awaited<ReturnType<typeof getAttemptView>>>;

export function ExamResult({ locale, view, stems, parents }: { locale: Locale; view: View; stems: Record<string, ReactNode>; parents: Record<string, ReactNode> }) {
  const t = getDict(locale).exams;
  const { attempt, exam } = view;
  const grading = attempt.status === "grading" || attempt.status === "submitted";
  const pct = attempt.maxScore > 0 ? Math.round((attempt.totalScore / attempt.maxScore) * 100) : 0;
  const qs = view.questions;
  const firstOfParent = qs.map((q, i) => !!q.parentId && q.parentId !== qs[i - 1]?.parentId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="hero-pattern rounded-3xl p-6 text-white">
        <p className="text-sm text-white/70">{t.result}</p>
        <h1 className="text-2xl font-bold">{exam.title}</h1>
        <p className="mt-4 text-4xl font-bold tabular-nums">
          {formatNumber(attempt.totalScore, locale)} <span className="text-xl text-white/70">/ {formatNumber(attempt.maxScore, locale)}</span>
        </p>
        <p className="text-white/80">{formatNumber(pct, locale)}%</p>
        {grading && <p className="mt-4 flex items-center gap-2 rounded-2xl bg-white/10 p-3 text-sm"><Hourglass className="size-4" /> {t.grading}</p>}
      </div>

      <ol className="mt-6 flex flex-col gap-5">
        {view.questions.map((q, i) => {
          const showParent = firstOfParent[i];
          const chosen = q.response && "optionIds" in q.response ? q.response.optionIds : [];
          const text = q.response && "text" in q.response ? q.response.text : q.response && "value" in q.response ? q.response.value : null;
          const icon =
            q.status === "pending" ? <Hourglass className="size-5 text-muted-foreground" /> :
            q.status === "needs_review" ? <CircleDashed className="size-5 text-warning" /> :
            q.status === "unanswered" ? <CircleDashed className="size-5 text-muted-foreground" /> :
            (q.score ?? 0) >= q.marks ? <CheckCircle2 className="size-5 text-success" /> :
            (q.score ?? 0) > 0 ? <CheckCircle2 className="size-5 text-warning" /> : <XCircle className="size-5 text-danger" />;
          return (
            <li key={q.id} className="flex flex-col gap-3">
              {showParent && <div className="rounded-3xl border border-accent/40 bg-accent-soft p-5">{parents[q.parentId!]}</div>}
              <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-primary">{q.partLabel ? `${q.partLabel})` : `${formatNumber(i + 1, locale)}.`}</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                    {icon} {q.status === "pending" ? "…" : formatNumber(q.score ?? 0, locale)} / {formatNumber(q.marks, locale)}
                  </span>
                </div>
                {stems[q.id]}

                {q.type === "matching" && (
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    {q.options.map((o) => {
                      const picked = q.response && "pairs" in q.response ? q.response.pairs[o.id] : undefined;
                      const ok = !!picked && picked === o.matchKey;
                      return (
                        <li key={o.id} className={`rounded-2xl border px-4 py-2.5 ${ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft"}`}>
                          {o.text} → <b>{picked || "—"}</b>
                          {!ok && <span className="ml-2 text-success">✓ {o.matchKey}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {q.type !== "matching" && q.options.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {q.options.map((o) => {
                      const picked = chosen.includes(o.id);
                      return (
                        <li
                          key={o.id}
                          className={`rounded-2xl border px-4 py-2.5 text-sm ${o.isCorrect ? "border-success bg-success-soft" : picked ? "border-danger bg-danger-soft" : "border-border"}`}
                        >
                          {q.type === "true_false" ? (o.text === "true" ? t.true : o.text === "false" ? t.false : o.text) : o.text}
                          {o.isCorrect && <span className="ml-2 font-semibold text-success">✓ {t.correct}</span>}
                          {picked && !o.isCorrect && <span className="ml-2 font-semibold text-danger">✗ {t.wrong}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {text !== null && (
                  <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-muted p-4 text-sm">{text || t.unanswered}</p>
                )}
                {text === null && q.options.length === 0 && q.status === "unanswered" && <p className="mt-3 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{t.unanswered}</p>}
                {q.status === "needs_review" && <p className="mt-2 text-sm text-warning">{t.pendingReview}</p>}
                {q.feedback && (
                  <p className="mt-3 rounded-2xl border border-border p-4 text-sm">
                    <span className="font-semibold">{t.feedback}: </span>
                    {q.feedback}
                  </p>
                )}
                {q.explanation && (
                  <p className="mt-3 rounded-2xl bg-secondary p-4 text-sm">
                    <span className="font-semibold">{t.explanation}: </span>
                    {q.explanation}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
