import type { Metadata } from "next";
import { ArrowRight, CalendarClock, Gauge, Hourglass, Layers, LogIn, Repeat, Scale, Shuffle, Target, TrendingDown, TrendingUp, Zap } from "@/components/icons";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { CoachAdvice } from "@/components/study/coach-advice";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { coachExtras, coachStats, savedAdvice } from "@/lib/coach";
import { insights, MIN_ANSWERS, type Insight, type Split, type TopicStat } from "@/lib/coach/rules";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { creditsFor } from "@/lib/credits";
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

  const [stats, extras] = await Promise.all([coachStats(user.id, lang), coachExtras(user.id)]);
  const [saved, credits] = await Promise.all([savedAdvice(user.id, stats, lang), creditsFor(user.id)]);
  const X = L.x;
  const found = insights(stats, extras);
  const typeName = (k: string) => (t.exams.types as Record<string, string>)[k] ?? k;
  const diffName = (k: string) => (t.quiz.levels as Record<string, string>)[k] ?? k;
  // One finding as a card: an icon, the sentence with its numbers, and where to act on it.
  const finding = (f: Insight): { icon: ReactNode; text: string; to?: string; tone: string } => {
    switch (f.kind) {
      case "up":
      case "down":
        return { icon: f.kind === "up" ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />, text: X[f.kind].replace("{now}", pct(f.now)).replace("{before}", pct(f.before)), tone: f.kind === "up" ? "tint-green" : "tint-rose" };
      case "rushing":
        return { icon: <Zap className="size-4" />, text: X.rushing.replace("{topic}", f.topic).replace("{sec}", num(f.sec)).replace("{pct}", pct(f.pct)), to: `/${lang}/exams/practice?subject=${f.subjectId}${f.chapterId ? `&chapter=${f.chapterId}` : ""}`, tone: "tint-amber" };
      case "slow":
        return { icon: <Hourglass className="size-4" />, text: X.slow.replace("{topic}", f.topic).replace("{sec}", num(f.sec)), tone: "tint-amber" };
      case "hardGap":
        return { icon: <Scale className="size-4" />, text: X.hardGap.replace("{easy}", pct(f.easy)).replace("{hard}", pct(f.hard)), to: `/${lang}/exams/practice`, tone: "tint-violet" };
      case "type":
        return { icon: <Layers className="size-4" />, text: X.type.replace("{type}", typeName(f.type)).replace("{pct}", pct(f.pct)), to: `/${lang}/exams/practice`, tone: "tint-blue" };
      case "guessing":
        return { icon: <Shuffle className="size-4" />, text: X.guessing.replace("{pct}", pct(f.pct)), tone: "tint-blue" };
      case "little":
        return { icon: <CalendarClock className="size-4" />, text: X.little.replace("{n}", num(f.n)), to: `/${lang}/study/planner`, tone: "tint-teal" };
      case "due":
        return { icon: <Repeat className="size-4" />, text: X.due.replace("{n}", num(f.n)), to: `/${lang}/dashboard/review`, tone: "tint-rose" };
    }
  };
  const bars = (title: string, rows: Split[], name: (k: string) => string) => (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{L.none}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-medium">{name(r.key)}</span>
                <span className="shrink-0 tabular-nums">
                  <span className={cn("font-semibold", r.pct < 0.6 ? "text-danger" : r.pct >= 0.8 ? "text-success" : "")}>{pct(r.pct)}</span>
                  <span className="text-xs text-muted-foreground"> · {L.answers.replace("{n}", num(r.answered))}</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full", r.pct < 0.6 ? "bg-danger" : r.pct >= 0.8 ? "bg-success" : "bg-foreground")} style={{ width: `${Math.max(2, Math.round(r.pct * 100))}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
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
      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 pb-10">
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
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-findings>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Gauge className="size-4" /> {X.findings}
              </h2>
              {found.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">{X.noFindings}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {found.map((f, i) => {
                    const c = finding(f);
                    return (
                      <li key={i} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", c.tone)}>{c.icon}</span>
                        <p className="min-w-0 flex-1 text-sm leading-relaxed">{c.text}</p>
                        {c.to && (
                          <Link href={c.to} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-xs font-semibold shadow-soft hover:bg-muted">
                            {X.open} <ArrowRight className="size-3.5" />
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {extras.weeks.length > 0 && (
              <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-weeks>
                <h2 className="text-base font-semibold">{X.weeks}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{X.weeksHint}</p>
                <div className="mt-4 flex h-36 items-end gap-2" aria-hidden>
                  {extras.weeks.map((w) => (
                    <div key={w.week} className="flex flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[11px] tabular-nums text-muted-foreground">{num(w.answered)}</span>
                      <div className={cn("w-full rounded-t-lg", w.pct !== null && w.pct < 0.6 ? "bg-danger/70" : "bg-foreground")} style={{ height: `${Math.max(4, Math.round((w.pct ?? 0) * 100))}px` }} />
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex gap-2">
                  {extras.weeks.map((w) => (
                    <span key={w.week} className="flex-1 truncate text-center text-[11px] text-muted-foreground">
                      {w.pct === null ? "—" : pct(w.pct)}
                    </span>
                  ))}
                </div>
                <ul className="sr-only">
                  {extras.weeks.map((w) => (
                    <li key={w.week}>
                      {formatDate(w.week, lang)}: {w.pct === null ? "—" : pct(w.pct)} · {L.answers.replace("{n}", num(w.answered))}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              {bars(X.byType, extras.byType, typeName)}
              {bars(X.byDifficulty, extras.byDifficulty, diffName)}
            </div>

            {list(L.weak, stats.weak, "weak")}
            {list(L.strong, stats.strong, "strong")}

            {extras.recent.length > 0 && (
              <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
                <h2 className="text-base font-semibold">{X.recent}</h2>
                <ul className="mt-3 flex flex-col divide-y divide-border">
                  {extras.recent.map((r) => (
                    <li key={r.id}>
                      <Link href={`/${lang}/exams/attempt/${r.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{r.title}</span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDate(r.at, lang)}
                            {r.custom ? ` · ${X.ownQuiz}` : ""}
                          </span>
                        </span>
                        <span className={cn("shrink-0 text-sm font-semibold tabular-nums", r.pct < 0.6 ? "text-danger" : r.pct >= 0.8 ? "text-success" : "")}>{pct(r.pct)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        <CoachAdvice L={L} lang={lang} saved={saved} credits={{ ...credits, cost: credits.prices.coach }} enough={stats.answered >= MIN_ANSWERS * 3} plannerHref={`/${lang}/study/planner`} />
      </div>
    </>
  );
}
