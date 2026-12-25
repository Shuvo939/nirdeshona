"use client";

import { ArrowRight, Award, BookOpenCheck, Code2, Flame, FlaskConical, Sparkles, Target } from "@/components/icons";

import Link from "@/components/ui/link";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

import { useIctMe } from "./me";

/** The signed-in student's HSC ICT dashboard: progress, up next, weak lessons, streak, badges. */
export function IctDashboard({ L, locale }: { L: IctLabels; locale: string }) {
  const { me } = useIctMe();
  if (!me) return null;
  const base = `/${locale}/ict`;
  const pct = Math.round((me.done / me.total) * 100);
  const max = Math.max(1, ...me.week.map((d) => d.count));
  return (
    <section className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" aria-label={L.progress}>
      <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <div className="flex items-center gap-4">
          <div className="relative grid size-20 shrink-0 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-muted" strokeWidth="3.5" />
              <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-success" strokeWidth="3.5" strokeDasharray={`${pct * 0.974} 100`} strokeLinecap="round" />
            </svg>
            <span className="text-lg font-bold">{pct}%</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{L.doneN.replace("{d}", String(me.done)).replace("{t}", String(me.total))}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Flame className="size-4 text-accent" /> {L.streak.replace("{n}", String(me.streak))}
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="size-4" /> {L.xp.replace("{n}", String(me.xp))}
              </span>
              <span className="inline-flex items-center gap-1">
                <Code2 className="size-4" /> {me.challenges.length} চ্যালেঞ্জ
              </span>
              <span className="inline-flex items-center gap-1">
                <FlaskConical className="size-4" /> {me.activity.lab ?? 0} ল্যাব
              </span>
            </p>
          </div>
        </div>
        {me.next && (
          <Link href={`${base}/${me.next.chapter}/${me.next.lesson}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-foreground p-3 text-background">
            <Target className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs opacity-70">{L.recommended}</span>
              <span className="block truncate font-semibold">{me.next.title}</span>
            </span>
            <ArrowRight className="size-4" />
          </Link>
        )}
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {me.chapters.map((c) => (
            <li key={c.n}>
              <Link href={`${base}/${c.slug}`} className="block rounded-2xl bg-muted/50 p-2.5 hover:bg-muted">
                <span className="block truncate text-xs font-semibold">
                  {L.chapter} {c.n}
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-background">
                  <span className="block h-full rounded-full bg-success" style={{ width: `${(c.done / c.lessons) * 100}%` }} />
                </span>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  {c.done}/{c.lessons}
                  {c.accuracy !== null && ` · ${c.accuracy}%`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        {me.weak.length > 0 && (
          <div className="rounded-3xl bg-card p-4 shadow-soft">
            <p className="flex items-center gap-1.5 font-bold">
              <BookOpenCheck className="size-4" /> {L.weak}
            </p>
            <p className="text-xs text-muted-foreground">{L.weakText}</p>
            <ul className="mt-2 flex flex-col">
              {me.weak.map((w) => (
                <li key={w.key}>
                  <Link href={`${base}/${w.chapter}/${w.lesson}`} className="flex items-center gap-2 rounded-xl py-1.5 text-sm hover:underline">
                    <span className="min-w-0 flex-1 truncate">{w.title}</span>
                    <span className="font-mono text-xs text-danger">
                      {w.score}/{w.total}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="rounded-3xl bg-card p-4 shadow-soft">
          <p className="mb-2 text-sm font-bold">{L.week}</p>
          <div className="flex h-16 items-end gap-1.5">
            {me.week.map((d) => (
              <span key={d.day} title={`${d.day}: ${d.count}`} className={cn("flex-1 rounded-t-md", d.count ? "bg-foreground" : "bg-muted")} style={{ height: `${Math.max(8, (d.count / max) * 100)}%` }} />
            ))}
          </div>
        </div>
        <div className="rounded-3xl bg-card p-4 shadow-soft">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
            <Award className="size-4" /> {L.badges}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {me.badges.map((b) => (
              <li key={b.id} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", b.got ? "bg-warning-soft" : "bg-muted text-muted-foreground opacity-60")}>
                {b.got ? "🏅 " : ""}
                {L.badgeNames[b.id] ?? b.id}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
