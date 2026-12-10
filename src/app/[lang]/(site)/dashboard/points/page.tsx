import type { Metadata } from "next";
import { ArrowBigUp, Award, BadgeCheck, BookOpen, ClipboardCheck, GraduationCap, Heart, Medal, MessageCircleQuestion, MessageSquare, PenLine, Puzzle, ThumbsUp, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { awardedBadges, pointsOf } from "@/lib/points";
import { ruleBadges } from "@/lib/points/badges";
import { badgeRules, getSettings } from "@/lib/settings";
import { LEVELS, levelOf, POINT_SOURCES, type PointSource } from "@/lib/points/rules";
import { profileStats } from "@/lib/profile";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const ICON: Record<PointSource, ReactNode> = {
  comment: <MessageSquare className="size-4" />,
  reaction: <Heart className="size-4" />,
  lesson: <BookOpen className="size-4" />,
  course: <GraduationCap className="size-4" />,
  exam: <ClipboardCheck className="size-4" />,
  exercise: <Puzzle className="size-4" />,
  helpful: <ThumbsUp className="size-4" />,
  article: <PenLine className="size-4" />,
  answer: <MessageCircleQuestion className="size-4" />,
  accepted: <BadgeCheck className="size-4" />,
  vote: <ArrowBigUp className="size-4" />,
};

/** "My points & badges": total, level and progress, this week, rank, where points came from, badges. */
export default async function MyPointsPage({ params }: PageProps<"/[lang]/dashboard/points">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/points`);
  const t = getDict(lang);
  const T = t.points;
  const n = (v: number) => formatNumber(v, lang);
  const [pts, stats, awarded] = await Promise.all([pointsOf(user.id), profileStats(user.id), awardedBadges(user.id)]);
  const lv = levelOf(pts.total);
  const nextName = LEVELS[lv.level]?.[lang];
  const rules = ruleBadges(user.role, stats, badgeRules(await getSettings()));
  const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

  return (
    <>
      <PageHero title={T.title} text={T.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: T.nav }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-6">
        <section className={card}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                {T.level.replace("{n}", n(lv.level))} · {lv.name[lang]}
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums sm:text-5xl">
                {n(pts.total)} <span className="text-lg font-semibold text-muted-foreground">{T.points}</span>
              </p>
            </div>
            <Trophy className="size-12 text-warning" aria-hidden />
          </div>
          <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(lv.progress * 100)}>
            <div className="h-full rounded-full bg-foreground transition-all" style={{ width: `${Math.max(2, lv.progress * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {lv.next === null ? T.maxLevel : T.toNext.replace("{n}", n(lv.next - pts.total)).replace("{name}", nextName ?? "")}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-muted/60 p-4">
              <dt className="text-sm text-muted-foreground">{T.thisWeek}</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">+{n(pts.week)}</dd>
            </div>
            <div className="rounded-2xl bg-muted/60 p-4">
              <dt className="text-sm text-muted-foreground">{T.rank}</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums">{pts.rank ? `#${n(pts.rank)}` : <span className="text-base font-semibold text-muted-foreground">{T.noRank}</span>}</dd>
            </div>
          </dl>
          <Link href={href(lang, "/leaderboard")} className="mt-4 inline-flex text-sm font-semibold underline-offset-4 hover:underline">
            {T.seeBoard} →
          </Link>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className={card}>
            <h2 className="text-xl">{T.breakdown}</h2>
            <ul className="mt-4 flex flex-col divide-y divide-border">
              {POINT_SOURCES.map((s) => (
                <li key={s} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground/80">{ICON[s]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{T.sources[s]}</span>
                    <span className="block text-xs text-muted-foreground">{T.each.replace("{n}", n(pts.weights[s]))}</span>
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="block font-semibold">{n(pts.counts[s] * pts.weights[s])}</span>
                    <span className="block text-xs text-muted-foreground">× {n(pts.counts[s])}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className="text-xl">{T.badges}</h2>
            {rules.length + awarded.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{T.noBadges}</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {rules.map((k) => (
                  <li key={k} className="flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
                    <Award className="size-5 shrink-0" /> <span className="font-medium">{t.profile.badges[k]}</span>
                  </li>
                ))}
                {awarded.map((b) => (
                  <li key={b.id} className="flex items-start gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-brand-deep">
                    <Medal className="mt-0.5 size-5 shrink-0 text-warning" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{lang === "en" ? b.labelEn : b.labelBn}</span>
                      <span className="block text-xs opacity-75">{b.note ? `${b.note} · ` : ""}{T.awarded}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
