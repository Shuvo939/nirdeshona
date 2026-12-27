import type { Metadata } from "next";
import { ArrowRight, Bookmark, CalendarCheck, Flame, Layers, Repeat, Shuffle, Sparkles, Target, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { OwnCards } from "@/components/study/own-cards";
import { EmptyArt } from "@/components/illustrations/art";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { plainStem } from "@/lib/content/plain-stem";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { reviewOverview, reviewStats, syncCards } from "@/lib/study";
import { addDays, dhakaNow } from "@/lib/study/planner-rules";
import { ownCardStats } from "@/lib/study/own-cards";
import { DAILY_GOAL, MAX_BOX } from "@/lib/study/srs";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const SIZES = [5, 10, 20] as const;
const RING = 2 * Math.PI * 34;

/**
 * The member's revision, in the dashboard: what is due now (start with 5, 10 or 20, or one subject),
 * the next seven days, each subject's progress, the questions that keep going wrong, the cards per
 * step and the last four weeks. The session itself is /dashboard/review/session.
 */
export default async function ReviewPage({ params }: PageProps<"/[lang]/dashboard/review">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/review`);
  const t = getDict(lang);
  const s = t.study;
  const D = s.dash;
  const bn = lang === "bn";
  const n = (v: number) => formatNumber(v, lang);
  await syncCards(user.id).catch(() => {});
  const [cards, stats, ov] = await Promise.all([ownCardStats(user.id).catch(() => ({ due: 0, total: 0, mastered: 0 })), reviewStats(user.id).catch(() => null), reviewOverview(user.id).catch(() => null)]);
  const session = (q: string) => href(lang, `/dashboard/review/session${q}`);

  const hero = <PageHero title={s.title} text={D.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: s.title }]} compact />;

  const own = <OwnCards lang={lang} due={cards.due} total={cards.total} />;
  if (!stats || stats.total === 0) {
    return (
      <>
        {hero}
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pb-8">
          {cards.total > 0 && own}
          <EmptyArt title={s.dueNone} text={s.empty} />
          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <h2 className="font-semibold">{D.howTitle}</h2>
            <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
              {D.how.map((x, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground">{n(i + 1)}</span>
                  {x}
                </li>
              ))}
            </ol>
            <Link href={href(lang, "/exams")} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              {s.emptyCta} <ArrowRight className="size-4" />
            </Link>
          </section>
          {cards.total === 0 && own}
        </div>
      </>
    );
  }

  const goalPct = Math.min(100, Math.round((stats.today / DAILY_GOAL) * 100));
  const today = dhakaNow().day;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const forecast = week.map((day) => ({ day, n: ov?.forecast.find((f) => f.day === day)?.n ?? 0 }));
  const fTop = Math.max(1, ...forecast.map((f) => f.n));
  const bTop = Math.max(1, ...stats.boxes);
  const weekday = (day: string) => new Intl.DateTimeFormat(bn ? "bn-BD" : "en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  const month = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  const byDay = new Map((ov?.days ?? []).map((d) => [d.day, d]));
  const dTop = Math.max(1, ...(ov?.days ?? []).map((d) => d.n));
  const answered = (ov?.days ?? []).reduce((a, d) => a + d.n, 0);
  const right = (ov?.days ?? []).reduce((a, d) => a + d.correct, 0);
  const subjectName = (x: { nameBn: string; nameEn: string | null }) => (bn ? x.nameBn : (x.nameEn ?? x.nameBn));
  const card = "rounded-3xl bg-card p-5 shadow-soft sm:p-6";

  const more = [
    { href: "/exams/practice", icon: Shuffle, title: s.practice, text: s.practiceText },
    { href: "/dashboard/saved?tab=questions", icon: Bookmark, title: s.saved, text: s.savedText },
    { href: "/study/coach", icon: Target, title: s.coach.title, text: D.coachText },
    { href: "/study/planner", icon: CalendarCheck, title: s.planner.title, text: D.plannerText },
    { href: "/study", icon: Sparkles, title: D.qod, text: D.qodText },
  ];

  return (
    <>
      {hero}
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        {/* Due now and how to start. */}
        <section className="overflow-hidden rounded-3xl bg-card shadow-soft p-4 text-foreground sm:p-6" data-review-hero>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground">{stats.due > 0 ? s.due : s.dueNone}</p>
              {stats.due > 0 ? (
                <p className="mt-0.5 font-display text-5xl font-bold leading-none tabular-nums">{n(stats.due)}</p>
              ) : (
                <>
                  <p className="mt-1 font-display text-2xl leading-snug">{s.allDone}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{stats.nextDue ? s.nextAt.replace("{t}", formatDate(stats.nextDue, lang, true)) : s.allDoneText}</p>
                </>
              )}
            </div>
            <div className="relative size-[5.25rem] shrink-0" role="img" aria-label={`${s.goal.replace("{n}", n(DAILY_GOAL))}: ${n(stats.today)}`}>
              <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r="34" fill="none" stroke="var(--muted)" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke={goalPct >= 100 ? "var(--success)" : "var(--foreground)"}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${(goalPct / 100) * RING} ${RING}`}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center leading-none">
                <span>
                  <span className="block text-lg font-bold tabular-nums">
                    {n(stats.today)}
                    <span className="text-xs font-normal text-muted-foreground">/{n(DAILY_GOAL)}</span>
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">{s.today}</span>
                </span>
              </div>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                [Flame, stats.streak, s.streak],
                [Layers, stats.total, s.total],
                [Trophy, stats.mastered, s.mastered],
              ] as const
            ).map(([Icon, v, label]) => (
              <div key={label} className="rounded-2xl bg-muted px-2.5 py-2">
                <dd className="flex items-center gap-1.5 text-lg font-bold tabular-nums">
                  <Icon className="size-4" /> {n(v)}
                </dd>
                <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>

          {stats.due > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href={session("?n=10")}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground sm:flex-none"
              >
                <Repeat className="size-4" /> {s.start}
              </Link>
              <span className="text-xs text-muted-foreground">{D.size}</span>
              {SIZES.filter((k) => k <= Math.max(5, stats.due)).map((k) => (
                <Link
                  key={k}
                  href={session(`?n=${k}`)}
                  className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-semibold tabular-nums hover:bg-muted"
                >
                  {D.sizeN.replace("{n}", n(k))}
                </Link>
              ))}
            </div>
          ) : (
            <Link href={href(lang, "/exams/practice")} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <Shuffle className="size-4" /> {s.practice}
            </Link>
          )}
        </section>

        {own}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Next seven days. */}
          <section className={card} data-forecast>
            <h2 className="font-semibold">{D.forecast}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{D.forecastHint}</p>
            <div className="mt-4 flex h-36 items-end gap-2" aria-hidden>
              {forecast.map((f, i) => (
                <div key={f.day} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-xs tabular-nums text-muted-foreground">{f.n ? n(f.n) : ""}</span>
                  <div className={cn("w-full rounded-t-lg", i === 0 ? "bg-foreground" : "bg-foreground/25")} style={{ height: `${Math.max(4, (f.n / fTop) * 100)}px` }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2">
              {forecast.map((f, i) => (
                <span key={f.day} className={cn("flex-1 truncate text-center text-[11px]", i === 0 ? "font-semibold" : "text-muted-foreground")}>
                  {i === 0 ? D.today : weekday(f.day)}
                </span>
              ))}
            </div>
            <ul className="sr-only">
              {forecast.map((f, i) => (
                <li key={f.day}>
                  {i === 0 ? D.today : weekday(f.day)}: {n(f.n)}
                </li>
              ))}
            </ul>
          </section>

          {/* Cards on each step. */}
          <section className={card}>
            <h2 className="font-semibold">{s.boxes}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{D.intervals}</p>
            <div className="mt-4 flex h-36 items-end gap-2" aria-hidden>
              {stats.boxes.map((v, k) => (
                <div key={k} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-xs tabular-nums text-muted-foreground">{v ? n(v) : ""}</span>
                  <div className={cn("w-full rounded-t-lg", k === MAX_BOX - 1 ? "bg-success" : "bg-foreground/25")} style={{ height: `${Math.max(4, (v / bTop) * 100)}px` }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2">
              {stats.boxes.map((_, k) => (
                <span key={k} className="flex-1 text-center text-[11px] text-muted-foreground">
                  {n(k + 1)}
                </span>
              ))}
            </div>
            <ul className="sr-only">
              {stats.boxes.map((v, k) => (
                <li key={k}>
                  {s.box.replace("{n}", n(k + 1))}: {n(v)}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Each subject: due now, mastered of all, one-subject session. */}
        {ov && ov.subjects.length > 0 && (
          <section className={card} data-subjects>
            <h2 className="font-semibold">{D.bySubject}</h2>
            <ul className="mt-3 divide-y divide-border">
              {ov.subjects.map((x) => (
                <li key={x.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{subjectName(x)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {(x.due ? D.subjectLine.replace("{d}", n(x.due)) : D.subjectDone).replace("{m}", n(x.mastered)).replace("{t}", n(x.total))}
                    </p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={x.mastered} aria-valuemin={0} aria-valuemax={x.total}>
                      <div className="h-full rounded-full bg-success" style={{ width: `${Math.round((x.mastered / Math.max(1, x.total)) * 100)}%` }} />
                    </div>
                  </div>
                  {x.due > 0 && (
                    <Link
                      href={session(`?n=10&subject=${x.id}`)}
                      aria-label={D.onlySubject.replace("{s}", subjectName(x))}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-xs font-semibold text-background"
                    >
                      <Repeat className="size-3.5" /> {D.reviewThis}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Questions that keep going wrong. */}
          {ov && ov.hardest.length > 0 && (
            <section className={card}>
              <h2 className="font-semibold">{D.hardest}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{D.hardestHint}</p>
              <ul className="mt-3 space-y-2">
                {ov.hardest.map((x) => (
                  <li key={x.id} className="rounded-2xl bg-muted/60 p-3">
                    <p className="line-clamp-2 text-sm">{plainStem(x.stem)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[bn ? x.subjectBn : (x.subjectEn ?? x.subjectBn), D.missed.replace("{n}", n(x.lapses)), s.box.replace("{n}", n(x.box))].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* The last four weeks. */}
          <section className={card} data-activity>
            <h2 className="font-semibold">{D.activity}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {answered ? D.activityLine.replace("{n}", n(answered)).replace("{p}", n(Math.round((right / answered) * 100))) : D.activityNone}
            </p>
            <div className="mt-4 grid max-w-xs grid-cols-7 gap-1.5">
              {month.map((day) => {
                const d = byDay.get(day);
                const level = d ? Math.ceil((d.n / dTop) * 3) : 0;
                return (
                  <span
                    key={day}
                    title={`${formatDate(day, lang)}: ${n(d?.n ?? 0)}`}
                    className={cn(
                      "aspect-square rounded-md",
                      level === 0 ? "bg-muted" : level === 1 ? "bg-foreground/25" : level === 2 ? "bg-foreground/55" : "bg-foreground",
                      day === today && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                    )}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex max-w-xs items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
              {D.less}
              {["bg-muted", "bg-foreground/25", "bg-foreground/55", "bg-foreground"].map((c) => (
                <span key={c} className={cn("size-3 rounded-sm", c)} />
              ))}
              {D.more}
            </div>
          </section>
        </div>

        <section className="rounded-3xl bg-card p-3 shadow-soft">
          <h2 className="px-3 pt-3 text-sm font-semibold">{D.tools}</h2>
          <ul className="mt-2 grid sm:grid-cols-2">
            {more.map((x) => (
              <li key={x.href}>
                <Link href={href(lang, x.href)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                    <x.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{x.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{x.text}</span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
