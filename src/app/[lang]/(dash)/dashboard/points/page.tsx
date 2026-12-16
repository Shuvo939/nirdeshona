import type { Metadata } from "next";
import { ArrowBigUp, Award, BadgeCheck, BookOpen, ClipboardCheck, GraduationCap, Heart, Medal, MessageCircleQuestion, MessageSquare, PenLine, Puzzle, ThumbsUp, TrendingUp, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { StatCard } from "@/components/dashboard/parts";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { TINTS } from "@/lib/content/tint";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { awardedBadges, pointsOf } from "@/lib/points";
import { ruleBadges } from "@/lib/points/badges";
import { badgeRules, getSettings } from "@/lib/settings";
import { LEVELS, levelOf, POINT_SOURCES, type PointSource } from "@/lib/points/rules";
import { profileStats } from "@/lib/profile";
import { cn, href } from "@/lib/utils";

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

/** "My points & badges": level card, this week and rank, the level ladder, where points came from, badges. */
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
  const pct = Math.round(lv.progress * 100);

  // Sources that earned something first, biggest first; the rest keep their order.
  const sources = POINT_SOURCES.map((s, i) => ({ s, i, earned: pts.counts[s] * pts.weights[s] })).sort((a, b) => b.earned - a.earned || a.i - b.i);
  const top = Math.max(1, ...sources.map((x) => x.earned));

  return (
    <>
      <PageHero title={T.title} text={T.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: T.nav }]}>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={href(lang, "/leaderboard")} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft">
            <Trophy className="size-4" /> {T.seeBoard}
          </Link>
        </div>
      </PageHero>
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <section className="relative overflow-hidden rounded-3xl bg-foreground p-5 text-background shadow-soft sm:p-6">
            <div className="orbit -right-16 -top-20 size-56 opacity-20" aria-hidden />
            <div className="relative flex items-center gap-4">
              <LevelRing pct={pct} level={n(lv.level)} />
              <div className="min-w-0">
                <p className="text-sm font-semibold opacity-70">
                  {T.level.replace("{n}", n(lv.level))} · {lv.name[lang]}
                </p>
                <p className="mt-1 font-display text-4xl leading-none tabular-nums sm:text-5xl">
                  {n(pts.total)} <span className="text-base font-semibold opacity-60">{T.points}</span>
                </p>
              </div>
            </div>
            <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-background/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="h-full rounded-full bg-background" style={{ width: `${Math.max(2, pct)}%` }} />
            </div>
            <p className="relative mt-2 text-sm opacity-70">
              {lv.next === null ? T.maxLevel : T.toNext.replace("{n}", n(lv.next - pts.total)).replace("{name}", nextName ?? "")}
            </p>
          </section>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <StatCard icon={<TrendingUp className="size-5" />} tint="tint-green" label={T.thisWeek} value={`+${n(pts.week)}`} />
            <StatCard
              icon={<Medal className="size-5" />}
              tint="tint-amber"
              label={T.rank}
              value={pts.rank ? `#${n(pts.rank)}` : <span className="font-sans text-sm font-semibold text-muted-foreground">{T.noRank}</span>}
            />
          </div>
        </div>

        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-3 text-[15px] font-semibold">{T.ladder}</h2>
          <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {LEVELS.map((l, i) => {
              const reached = i + 1 <= lv.level;
              const current = i + 1 === lv.level;
              return (
                <li key={l.min} className={cn("flex flex-col items-center rounded-2xl px-1 py-2.5 text-center", current ? "bg-foreground text-background" : reached ? "bg-muted" : "")} aria-current={current ? "step" : undefined}>
                  <span className={cn("grid size-8 place-items-center rounded-full text-sm font-bold tabular-nums", current ? "bg-background text-foreground" : reached ? "bg-foreground text-background" : "border border-dashed border-border text-muted-foreground")}>{n(i + 1)}</span>
                  <span className={cn("mt-1.5 w-full truncate text-xs font-semibold", !reached && "text-muted-foreground")}>{l[lang]}</span>
                  <span className={cn("text-[11px] tabular-nums", current ? "opacity-70" : "text-muted-foreground")}>{n(l.min)}+</span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <h2 className="mb-2 text-[15px] font-semibold">{T.breakdown}</h2>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {sources.map(({ s, i, earned }) => {
                const tint = TINTS[i % TINTS.length];
                return (
                  <li key={s} className={cn("flex items-center gap-3 py-2.5", !earned && "opacity-60")}>
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tint)}>{ICON[s]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-medium">{T.sources[s]}</span>
                        <span className="shrink-0 font-semibold tabular-nums">{n(earned)}</span>
                      </span>
                      <span className={cn("mt-1.5 block h-1.5 overflow-hidden rounded-full", earned ? tint : "bg-muted")}>
                        {!!earned && <span className="block h-full rounded-full bg-current" style={{ width: `${Math.max(3, (earned / top) * 100)}%` }} />}
                      </span>
                      <span className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground">
                        <span>{T.each.replace("{n}", n(pts.weights[s]))}</span>
                        <span className="tabular-nums">× {n(pts.counts[s])}</span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="self-start rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
              {T.badges}
              {rules.length + awarded.length > 0 && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{n(rules.length + awarded.length)}</span>}
            </h2>
            {rules.length + awarded.length === 0 ? (
              <p className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground/70">
                  <Award className="size-4" />
                </span>
                <span className="pt-1">{T.noBadges}</span>
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                {awarded.map((b) => (
                  <li key={b.id} className="flex items-start gap-3 rounded-2xl bg-accent-soft p-3 text-brand-deep">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-warning">
                      <Medal className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug">{lang === "en" ? b.labelEn : b.labelBn}</span>
                      <span className="block text-xs opacity-75">
                        {b.note ? `${b.note} · ` : ""}
                        {T.awarded}
                      </span>
                    </span>
                  </li>
                ))}
                {rules.map((k, i) => (
                  <li key={k} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", TINTS[(i + 2) % TINTS.length])}>
                      <Award className="size-5" />
                    </span>
                    <span className="min-w-0 text-sm font-semibold leading-snug">{t.profile.badges[k]}</span>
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

/** Progress to the next level as a ring around the level number (on the dark card). */
function LevelRing({ pct, level }: { pct: number; level: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-[72px] shrink-0 place-items-center">
      <svg viewBox="0 0 60 60" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="30" cy="30" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="5" />
        {pct > 0 && <circle cx="30" cy="30" r={r} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />}
      </svg>
      <span className="relative flex flex-col items-center leading-none">
        <Trophy className="size-4 text-warning" aria-hidden />
        <span className="mt-1 font-display text-xl">{level}</span>
      </span>
    </span>
  );
}
