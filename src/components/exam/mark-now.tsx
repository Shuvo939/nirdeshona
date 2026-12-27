"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { markAttemptNow } from "@/app/actions/guest-exams";
import { Coins, Hourglass, Loader2 } from "@/components/icons";
import { GetCredits } from "@/components/credits/get-credits";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";

/** On a result: written answers that wait for credits, and the button that marks them. */
export function MarkNow({ attemptId, answers, cost, left, renewsAt, lang }: { attemptId: string; answers: number; cost: number; left: number; renewsAt: string | null; lang: Locale }) {
  const T = creditText(lang);
  const router = useRouter();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const n = (v: number) => formatNumber(v, lang);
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
            onClick={() =>
              start(async () => {
                setFailed(false);
                const r = await markAttemptNow(attemptId).catch(() => ({ error: "failed" }));
                if (r?.error) setFailed(true);
                router.refresh();
              })
            }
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
      {failed && <p className="mt-2 text-sm text-danger">{T.markFailed}</p>}
    </section>
  );
}
