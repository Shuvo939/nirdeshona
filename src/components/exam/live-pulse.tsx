"use client";

import { Radio } from "@/components/icons";
import { useEffect, useState } from "react";

import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { shortDuration } from "@/lib/exam/format";

type Data = { live: { active: number; submitted: number } | null; top: { name: string; image: string | null; score: number; max: number; timeMs: number }[] };
type Labels = { liveNow: string; liveActive: string; liveSubmitted: string; liveTop: string; liveUpdated: string };

/**
 * While a live exam runs: how many are writing and have submitted, and the top five so far.
 * Polls /api/exams/<id>/live every 20 seconds while the tab is visible (Durable Object, not Postgres).
 */
export function LivePulse({ examId, locale, labels }: { examId: string; locale: Locale; labels: Labels }) {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/exams/${examId}/live`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
        .then((d) => alive && d && setData(d))
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 20_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, [examId]);

  if (!data?.live) return null;
  const n = (v: number) => formatNumber(v, locale);
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6" aria-live="polite">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
        </span>
        {labels.liveNow}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-muted p-3">
          <p className="font-display text-3xl tabular-nums">{n(data.live.active)}</p>
          <p className="text-xs text-muted-foreground">{labels.liveActive}</p>
        </div>
        <div className="rounded-2xl bg-muted p-3">
          <p className="font-display text-3xl tabular-nums">{n(data.live.submitted)}</p>
          <p className="text-xs text-muted-foreground">{labels.liveSubmitted}</p>
        </div>
      </div>
      {data.top.length > 0 && (
        <>
          <p className="mt-4 mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Radio className="size-4 text-danger" /> {labels.liveTop}
          </p>
          <ol className="flex flex-col gap-1.5">
            {data.top.map((r, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2 text-sm">
                <span className="w-5 text-center font-semibold tabular-nums">{n(i + 1)}</span>
                <UserAvatar name={r.name} image={r.image} className="size-7" />
                <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                <span className="text-right tabular-nums">
                  <b>
                    {n(r.score)}/{n(r.max)}
                  </b>
                  <span className="block text-[11px] text-muted-foreground">{shortDuration(r.timeMs, locale)}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">{labels.liveUpdated}</p>
    </section>
  );
}
