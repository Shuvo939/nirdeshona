"use client";

import { CalendarCheck, Lightbulb, ListChecks, Sparkles } from "lucide-react";
import { useState } from "react";

import Link from "@/components/ui/link";
import type { CoachPlan } from "@/lib/coach/rules";
import type { Dict } from "@/lib/i18n/dict";
import { formatNumber } from "@/lib/i18n/config";

type L = Dict["study"]["coach"];
type Saved = { plan: CoachPlan; createdAt: string; current: boolean } | null;
type Result = { ok: true; plan: CoachPlan; createdAt: string; cached: boolean; remaining: number | null } | { ok: false; error: keyof L["errors"] };

/** The AI coach's 7-day plan: the saved one first, a button to ask (again) (lib/coach). */
export function CoachAdvice({ L, lang, saved, remaining: initialRemaining, enough, plannerHref }: { L: L; lang: "bn" | "en"; saved: Saved; remaining: number | null; enough: boolean; plannerHref: string }) {
  const [advice, setAdvice] = useState(saved);
  const [cached, setCached] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  const num = (x: number) => formatNumber(x, lang);

  async function ask() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/study/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang }) });
      const r = (await res.json().catch(() => ({ ok: false, error: res.status === 429 ? "slow" : "unavailable" }))) as Result | { error: string };
      if ("ok" in r && r.ok) {
        setAdvice({ plan: r.plan, createdAt: r.createdAt, current: true });
        setCached(r.cached);
        setRemaining(r.remaining);
      } else {
        const code = ("error" in r && r.error in L.errors ? r.error : res.status === 429 ? "slow" : "unavailable") as keyof L["errors"];
        if (code === "quota") setRemaining(0);
        setError(L.errors[code]);
      }
    } catch {
      setError(L.errors.unavailable);
    } finally {
      setBusy(false);
    }
  }

  const date = advice ? new Date(advice.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  const showButton = !advice || !advice.current;

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="size-4" /> {L.ai}
        </h2>
        {advice && (
          <span className="text-xs text-muted-foreground">
            {L.made} {date}
          </span>
        )}
      </div>

      {advice && (
        <div className="flex flex-col gap-4">
          {cached && <p className="text-xs text-muted-foreground">{L.same}</p>}
          {!advice.current && <p className="text-xs text-muted-foreground">{L.old}</p>}
          <p className="text-[0.95rem] leading-relaxed">{advice.plan.summary}</p>
          {advice.plan.steps.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <ListChecks className="size-4" /> {L.plan}
              </h3>
              <ol className="mt-2 flex list-decimal flex-col gap-1.5 ps-5 text-sm leading-relaxed">
                {advice.plan.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          )}
          {advice.plan.tips.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Lightbulb className="size-4" /> {L.tips}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {advice.plan.tips.map((x, i) => (
                  <li key={i} className="rounded-2xl bg-muted/60 px-3 py-2 text-sm">
                    <span className="font-semibold">{x.topic}:</span> {x.tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href={plannerHref} className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
            <CalendarCheck className="size-4" /> {L.routine}
          </Link>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {showButton && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={ask}
            disabled={busy || !enough || remaining === 0}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50"
          >
            <Sparkles className="size-4" /> {busy ? L.working : advice ? L.refresh : L.ask}
          </button>
          <span className="text-xs text-muted-foreground">{remaining === null ? L.unlimited : L.left.replace("{n}", num(remaining))}</span>
        </div>
      )}
      {!enough && !advice && <p className="text-xs text-muted-foreground">{L.errors.few}</p>}
      <p className="text-xs text-muted-foreground">{L.note}</p>
    </section>
  );
}
