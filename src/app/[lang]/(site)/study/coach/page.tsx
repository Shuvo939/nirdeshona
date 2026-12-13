import type { Metadata } from "next";
import { ArrowRight, LogIn, Target, TrendingDown, TrendingUp } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { CoachAdvice } from "@/components/study/coach-advice";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { coachAllowance, coachStats, savedAdvice } from "@/lib/coach";
import { MIN_ANSWERS, type TopicStat } from "@/lib/coach/rules";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/coach">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.coach;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/coach`, languages: { bn: "/bn/study/coach", en: "/en/study/coach" } } };
}

export default async function CoachPage({ params }: PageProps<"/[lang]/study/coach">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.study.coach;
  const user = await getSessionUser();
  const num = (x: number) => formatNumber(x, lang);
  const pct = (x: number) => `${num(Math.round(x * 100))}%`;

  const hero = (
    <PageHero
      title={L.title}
      text={L.text}
      crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.title, href: href(lang, "/study") }, { label: L.title }]}
      aside={
        <IconArt>
          <Target className="size-[38%]" />
        </IconArt>
      }
    />
  );

  if (!user) {
    return (
      <>
        {hero}
        <div className="mx-auto max-w-3xl px-4 pb-10">
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-lg font-semibold">{L.login}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{L.loginText}</p>
            </div>
            <Link
              href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study/coach`)}`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
            >
              <LogIn className="size-4" /> {t.nav.login}
            </Link>
          </section>
        </div>
      </>
    );
  }

  const stats = await coachStats(user.id, lang);
  const [saved, allowance] = await Promise.all([savedAdvice(user.id, stats, lang), coachAllowance(user.id)]);
  const trendUp = stats.recentPct !== null && stats.earlierPct !== null ? stats.recentPct >= stats.earlierPct : null;
  const practice = (s: TopicStat) => `/${lang}/exams/practice?subject=${s.subjectId}${s.chapterId ? `&chapter=${s.chapterId}` : ""}`;

  const list = (title: string, items: TopicStat[], tone: "weak" | "strong") => (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{L.none}</p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {items.map((s) => (
            <li key={s.key} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{s.chapter ?? s.subject}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.chapter ? `${s.subject} · ` : ""}
                  {L.answers.replace("{n}", num(s.answered))}
                  {s.avgSec > 0 ? ` · ${L.perQ.replace("{n}", num(s.avgSec))}` : ""}
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", tone === "weak" ? "bg-danger" : "bg-success")} style={{ width: `${Math.round(s.pct * 100)}%` }} />
                </div>
              </div>
              <span className={cn("w-12 shrink-0 text-right text-sm font-semibold tabular-nums", tone === "weak" ? "text-danger" : "text-success")}>{pct(s.pct)}</span>
              {tone === "weak" && (
                <Link href={practice(s)} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold hover:bg-muted">
                  {L.practice} <ArrowRight className="size-3.5" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <>
      {hero}
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pb-10">
        {stats.answered === 0 ? (
          <section className="flex flex-col items-start gap-4 rounded-3xl bg-card p-6 shadow-soft sm:p-8">
            <p className="text-sm text-muted-foreground">{L.empty}</p>
            <Link href={`/${lang}/exams/practice`} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              {L.start} <ArrowRight className="size-4" />
            </Link>
          </section>
        ) : (
          <>
            <section className="grid grid-cols-3 gap-3">
              <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                <p className="text-xs text-muted-foreground">{L.answered}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{num(stats.answered)}</p>
              </div>
              <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                <p className="text-xs text-muted-foreground">{L.overall}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{stats.pct === null ? "—" : pct(stats.pct)}</p>
              </div>
              <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                <p className="text-xs text-muted-foreground">{L.trend}</p>
                <p className="mt-1 flex items-center gap-1 text-2xl font-bold tabular-nums">
                  {stats.recentPct === null ? "—" : pct(stats.recentPct)}
                  {trendUp !== null && (trendUp ? <TrendingUp className="size-5 text-success" /> : <TrendingDown className="size-5 text-danger" />)}
                </p>
                {stats.earlierPct !== null && <p className="mt-0.5 text-xs text-muted-foreground">{L.before.replace("{p}", pct(stats.earlierPct))}</p>}
              </div>
            </section>
            {list(L.weak, stats.weak, "weak")}
            {list(L.strong, stats.strong, "strong")}
          </>
        )}
        <CoachAdvice L={L} lang={lang} saved={saved} remaining={allowance.remaining} enough={stats.answered >= MIN_ANSWERS * 3} plannerHref={`/${lang}/study/planner`} />
      </div>
    </>
  );
}
