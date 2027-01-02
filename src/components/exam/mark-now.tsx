"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { markAttemptNow, markAttemptWithOwn } from "@/app/actions/guest-exams";
import { Coins, Hourglass, Loader2, Sparkles } from "@/components/icons";
import { GetCredits } from "@/components/credits/get-credits";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { OWN } from "@/lib/ai/own-rules";
import type { OwnMarking } from "@/lib/exam/own-mark";

/** On a result: written answers that wait for credits, and the button that marks them. */
export function MarkNow({ attemptId, answers, cost, left, renewsAt, own, lang }: { attemptId: string; answers: number; cost: number; left: number; renewsAt: string | null; /** Their own AI may mark some of them. */ own?: OwnMarking | null; lang: Locale }) {
  const T = creditText(lang);
  const router = useRouter();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const n = (v: number) => formatNumber(v, lang);
  const run = (mark: typeof markAttemptNow) =>
    start(async () => {
      setFailed(false);
      const r = await mark(attemptId).catch(() => ({ error: "failed" }));
      if (r?.error) setFailed(true);
      router.refresh();
    });
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6 print:hidden" data-mark-now>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Hourglass className="size-5 shrink-0 text-warning" /> {T.waitTitle.replace("{n}", n(answers))}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{T.waitText}</p>
      {left > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(markAttemptNow)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy && <Loader2 className="size-4 animate-spin" />} {T.markNow}
          </button>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
            <Coins className="size-4" /> {T.cost.replace("{n}", n(Math.min(cost, left)))}, {T.left.replace("{n}", n(left))}
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm font-semibold">{T.waitNoCredits}</p>
          {renewsAt && <p className="mt-0.5 text-sm text-muted-foreground">{T.renews.replace("{d}", formatDate(renewsAt, lang))}</p>}
          <GetCredits lang={lang} className="mt-3 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            {T.get}
          </GetCredits>
        </div>
      )}
      {own && (
        <div className="mt-4 border-t border-border pt-4" data-mark-own>
          {own.failed && <p className="mb-2 text-sm text-warning">{T.markOwnFailed}</p>}
          <button type="button" disabled={busy} onClick={() => run(markAttemptWithOwn)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 py-2 text-left text-sm font-semibold hover:bg-muted disabled:opacity-60">
            <Sparkles className="size-4 shrink-0" /> {T.markOwn.replace("{p}", OWN[own.provider as keyof typeof OWN].name)}
          </button>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{T.markOwnNote.replace("{n}", n(own.n))}</p>
        </div>
      )}
      {failed && <p className="mt-2 text-sm text-danger">{T.markFailed}</p>}
    </section>
  );
}
