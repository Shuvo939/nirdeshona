import type { Metadata } from "next";
import { ArrowRight, Bookmark, CalendarCheck, ChartNoAxesColumn, FileText, Flame, ListChecks, LogIn, PenLine, Repeat, Shuffle, Sparkles, Target, Trophy, Layers } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { QodCard } from "@/components/study/qod-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { DAILY_GOAL, MAX_BOX } from "@/lib/study/srs";
import { questionOfTheDay, reviewStats, syncCards, type ReviewStats } from "@/lib/study";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study`, languages: { bn: "/bn/study", en: "/en/study" } } };
}

export default async function StudyHub({ params }: PageProps<"/[lang]/study">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const s = t.study;
  const n = (v: number) => formatNumber(v, lang);
  const user = await getSessionUser();
  let stats: ReviewStats | null = null;
  if (user) {
    await syncCards(user.id).catch(() => {});
    stats = await reviewStats(user.id).catch(() => null);
  }
  const qod = await questionOfTheDay().catch(() => null);
  const top = stats ? Math.max(1, ...stats.boxes) : 1;
  const goalPct = stats ? Math.min(100, Math.round((stats.today / DAILY_GOAL) * 100)) : 0;

  const tools = [
    { href: "/study/tutor", icon: Sparkles, title: s.tutor.title, text: s.tutor.hubText },
    { href: "/study/writing", icon: PenLine, title: s.writing.title, text: s.writing.hubText },
    { href: "/study/pdf", icon: FileText, title: s.pdf.title, text: s.pdf.hubText },
    { href: "/study/quiz-maker", icon: ListChecks, title: s.quizMaker.title, text: s.quizMaker.hubText },
    { href: "/study/coach", icon: Target, title: s.coach.title, text: s.coach.hubText },
    { href: "/study/planner", icon: CalendarCheck, title: s.planner.title, text: s.planner.hubText },
    { href: "/exams/practice", icon: Shuffle, title: s.practice, text: s.practiceText },
    { href: "/dashboard/saved?tab=questions", icon: Bookmark, title: s.saved, text: s.savedText },
    { href: "/dashboard/results", icon: ChartNoAxesColumn, title: s.results, text: s.resultsText },
  ];

  return (
    <>
      <PageHero
        title={s.title}
        text={s.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: s.title }]}
        aside={
          <IconArt>
            <Repeat className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {!user ? (
            <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2 className="text-lg font-semibold">{s.login}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{s.loginText}</p>
              </div>
              <Link
                href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study`)}`}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
              >
                <LogIn className="size-4" /> {t.nav.login}
              </Link>
            </section>
          ) : stats && stats.total === 0 ? (
            <section className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
              <p className="text-sm text-muted-foreground">{s.empty}</p>
              <Link href={href(lang, "/exams")} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
                {s.emptyCta} <ArrowRight className="size-4" />
              </Link>
            </section>
          ) : stats ? (
            <section className="rounded-3xl bg-card p-6 shadow-soft sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">{stats.due > 0 ? s.due : s.dueNone}</p>
                  {stats.due > 0 ? (
                    <p className="mt-1 font-display text-5xl font-bold tabular-nums">{n(stats.due)}</p>
                  ) : (
                    <>
                      <p className="mt-1 text-xl font-semibold">{s.allDone}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{stats.nextDue ? s.nextAt.replace("{t}", formatDate(stats.nextDue, lang, true)) : s.allDoneText}</p>
                    </>
                  )}
                </div>
                {stats.due > 0 && (
                  <Link href={href(lang, "/study/review")} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background">
                    <Repeat className="size-4" /> {s.start}
                  </Link>
                )}
              </div>
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>{s.goal.replace("{n}", n(DAILY_GOAL))}</span>
                  <span className="tabular-nums">
                    {n(stats.today)}/{n(DAILY_GOAL)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-foreground" style={{ width: `${goalPct}%` }} />
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: Flame, label: s.streak, v: stats.streak },
                  { icon: Target, label: s.today, v: stats.today },
                  { icon: Layers, label: s.total, v: stats.total },
                  { icon: Trophy, label: s.mastered, v: stats.mastered },
                ].map((x) => (
                  <div key={x.label} className="rounded-2xl bg-muted/60 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <x.icon className="size-3.5" /> {x.label}
                    </dt>
                    <dd className="mt-1 text-xl font-bold tabular-nums">{n(x.v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {qod ? (
            <QodCard
              q={{ id: qod.id, stem: qod.stem, options: qod.options, subject: qod.subject ? pick({ nameBn: qod.subject.bn, nameEn: qod.subject.en }, "name", lang) : null }}
              locale={lang}
              labels={s}
              notOpen={t.exams.notOpen}
            />
          ) : (
            <section className="rounded-3xl bg-card p-6 text-sm text-muted-foreground shadow-soft">{s.qodNone}</section>
          )}
        </div>

        <aside className="space-y-6">
          {stats && stats.total > 0 && (
            <section className="rounded-3xl bg-card p-6 shadow-soft">
              <h2 className="text-sm font-semibold">{s.boxes}</h2>
              <div className="mt-4 flex h-32 items-end gap-2" aria-hidden>
                {stats.boxes.map((v, k) => (
                  <div key={k} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-xs tabular-nums text-muted-foreground">{n(v)}</span>
                    <div className={k === MAX_BOX - 1 ? "w-full rounded-t-lg bg-foreground" : "w-full rounded-t-lg bg-foreground/25"} style={{ height: `${Math.max(4, (v / top) * 96)}px` }} />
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
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{s.boxHint}</p>
            </section>
          )}
          <section className="rounded-3xl bg-card p-3 shadow-soft">
            <h2 className="px-3 pt-3 text-sm font-semibold">{s.tools}</h2>
            <ul className="mt-2">
              {tools.map((x) => (
                <li key={x.href}>
                  <Link href={href(lang, x.href)} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted">
                      <x.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{x.title}</span>
                      <span className="block text-xs text-muted-foreground">{x.text}</span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
