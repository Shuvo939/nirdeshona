"use client";

import { useState, useTransition } from "react";

import { checkAction, planToRoutineAction } from "@/app/actions/study-planner";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import { CalendarCheck, Check, Lightbulb, Loader2, Sparkles } from "@/components/icons";
import Link from "@/components/ui/link";
import type { CoachPlan } from "@/lib/coach/rules";
import type { PlanTask } from "@/lib/coach/tasks";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { coachText } from "@/lib/i18n/coach";
import type { Dict } from "@/lib/i18n/dict";
import { duration } from "@/lib/i18n/planner";
import { startPath } from "@/lib/study/plan-items";
import { cn, href } from "@/lib/utils";

import { useToolNav } from "../kit/nav";
import { OwnMark } from "@/components/credits/own-line";
import { ownHeaders, sawOwn, useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

export type Advice = { plan: CoachPlan; batch: string | null; tasks: PlanTask[]; createdAt: string; current: boolean };
type Errors = Dict["study"]["coach"]["errors"];
type Reply = ({ ok: true; own?: boolean; cached: boolean; remaining: number | null } & Omit<Advice, "current">) | { ok?: false; error: string };

/** The AI's 7 days as things to tick, each with its start, and one tap to put them in the routine. */
export function CoachPlanCard({ lang, saved, credits, enough, errors, sample }: { lang: Locale; saved: Advice | null; credits: ToolCredits | null; enough: boolean; errors: Errors; sample?: boolean }) {
  const T = coachText(lang);
  const P = T.plan;
  const router = useToolNav();
  const [, begin] = useTransition();
  const [advice, setAdvice] = useState(saved);
  const [cached, setCached] = useState(false);
  const [busy, setBusy] = useState<"ask" | "place" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(credits?.left ?? 0);
  const num = (x: number) => formatNumber(x, lang);

  const own = useOwn("coach", !!credits);

  async function ask() {
    if (busy || !credits) return;
    setBusy("ask");
    setError(null);
    try {
      const res = await fetch("/api/study/coach", { method: "POST", headers: { "content-type": "application/json", ...ownHeaders(credits.cost) }, body: JSON.stringify({ lang }) });
      const r = (await res.json().catch(() => ({ error: "unavailable" }))) as Reply;
      if (r.ok) {
        setAdvice({ plan: r.plan, batch: r.batch, tasks: r.tasks, createdAt: r.createdAt, current: true });
        setCached(r.cached);
        sawOwn("coach", r.own);
        if (r.remaining !== null) setLeft(r.remaining);
      } else {
        const code = r.error in errors ? r.error : res.status === 429 ? "slow" : "unavailable";
        if (code === "quota") setLeft((v) => Math.min(v, credits.cost - 1));
        setError(ownSay(lang, r.error) ?? errors[code as keyof Errors]);
      }
    } catch {
      setError(errors.unavailable);
    }
    setBusy(null);
  }

  function tick(t: PlanTask) {
    if (sample) return openLogin();
    const set = (done: boolean) => setAdvice((a) => a && { ...a, tasks: a.tasks.map((x) => (x.id === t.id ? { ...x, done } : x)) });
    set(!t.done);
    begin(async () => {
      // A task's own row knows its day; the action ignores this one.
      const r = await checkAction({ kind: "task", id: t.id }, t.day ?? "2026-01-01", !t.done).catch(() => ({ error: "failed" }));
      if (r.error) set(t.done);
    });
  }

  async function place() {
    if (sample) return openLogin();
    if (!advice?.batch) return;
    setBusy("place");
    setError(null);
    const r = await planToRoutineAction(advice.batch).catch(() => ({ error: "failed", n: 0 }));
    setBusy(null);
    if (r.error) return setError(r.error === "not_found" ? P.noPlace : errors.unavailable);
    toast(P.placed.replace("{n}", num(r.n ?? 0)));
    setAdvice((a) => a && { ...a, tasks: a.tasks.map((x) => (x.day || x.done ? x : { ...x, day: "placed" })) });
    router.refresh();
  }

  const tasks = advice?.tasks ?? [];
  const lines = advice?.plan.steps.filter((s): s is string => typeof s === "string") ?? [];
  const days = [...new Set(tasks.map((t) => t.pos))];
  const loose = tasks.some((t) => !t.day && !t.done);

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-coach-plan>
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="size-5" /> {P.title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {advice ? [P.made.replace("{d}", formatDate(advice.createdAt, lang)), tasks.length ? P.progress.replace("{d}", num(tasks.filter((t) => t.done).length)).replace("{t}", num(tasks.length)) : ""].filter(Boolean).join(", ") : P.text}
        </p>
      </div>

      {advice && (
        <>
          {cached && <p className="text-sm text-muted-foreground">{P.same}</p>}
          <p className="text-[0.95rem] leading-relaxed">{advice.plan.summary}</p>
          <OwnMark of="coach" lang={lang} />
          {days.map((d) => (
            <div key={d}>
              <h3 className="text-sm font-semibold text-muted-foreground">{P.day.replace("{n}", num(d))}</h3>
              <ul className="mt-1.5 flex flex-col gap-2">
                {tasks
                  .filter((t) => t.pos === d)
                  .map((t) => {
                    const path = startPath(t);
                    return (
                      <li key={t.id} className={cn("flex items-start gap-3 rounded-2xl p-3", t.done ? "bg-success-soft" : "bg-muted/60")} data-coach-task={t.activity}>
                        <button type="button" onClick={() => tick(t)} aria-pressed={t.done} aria-label={t.title} className={cn("grid size-11 shrink-0 place-items-center rounded-full border-2 transition", t.done ? "border-success bg-success text-white" : "border-border bg-card hover:border-foreground")}>
                          {t.done && <Check className="size-5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={cn("break-words text-[0.95rem] font-medium leading-snug", t.done && "text-muted-foreground")}>{t.title}</p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {duration(t.minutes, lang)}
                            {t.day && !t.done ? `, ${P.inRoutine}` : ""}
                          </p>
                        </div>
                        {!t.done && path && (
                          <Link href={href(lang, path)} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background">
                            {lang === "bn" ? "শুরু" : "Start"}
                          </Link>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
          {tasks.length === 0 && lines.length > 0 && (
            <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-sm leading-relaxed">
              {lines.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}
          {tasks.length > 0 && (
            <div>
              {loose ? (
                <button type="button" disabled={busy !== null} onClick={() => void place()} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50 sm:w-auto" data-to-routine>
                  {busy === "place" ? <Loader2 className="size-4 animate-spin" /> : <CalendarCheck className="size-4" />} {P.toRoutine}
                </button>
              ) : (
                <Link href={href(lang, "/study/planner")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70">
                  <CalendarCheck className="size-4" /> {P.openRoutine}
                </Link>
              )}
            </div>
          )}
          {advice.plan.tips.length > 0 && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                <Lightbulb className="size-4" /> {P.tips}
              </summary>
              <ul className="mt-1 flex flex-col gap-2">
                {advice.plan.tips.map((x) => (
                  <li key={x.topic + x.tip} className="rounded-2xl bg-muted/60 px-3.5 py-2.5 text-sm leading-relaxed">
                    <span className="font-semibold">{x.topic}:</span> {x.tip}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {!sample && credits && (!advice || !advice.current) && (
        <div className="flex flex-col gap-3">
          {advice && <p className="text-sm text-muted-foreground">{P.old}</p>}
          <button type="button" onClick={() => void ask()} disabled={busy !== null || !enough || (left < credits.cost && !own.goes(true))} className={cn("inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold disabled:opacity-50 sm:w-auto sm:self-start", advice ? "bg-muted hover:bg-border/70" : "bg-foreground text-background")}>
            {busy === "ask" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {busy === "ask" ? P.working : advice ? P.again : P.ask}
          </button>
          {enough ? <CreditLine cost={credits.cost} left={left} renewsAt={credits.renewsAt} lang={lang} tool="coach" /> : <p className="text-sm text-muted-foreground">{errors.few}</p>}
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">{P.note}</p>
    </section>
  );
}
