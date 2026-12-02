import type { Metadata } from "next";
import { Bookmark, ChevronRight, ClipboardCheck, Hourglass, Medal, Percent, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ArticleCard } from "@/components/content/article-card";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { savedArticles } from "@/lib/content/queries";
import { listMyAttempts } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 bg-card p-4 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none text-brand-deep">{value}</span>
        <span className="mt-1 block truncate text-sm text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}

const pct = (score: number, max: number) => (max > 0 ? Math.round((score / max) * 100) : 0);

export default async function Dashboard({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const user = await requireUser(locale, `/${locale}/dashboard`);
  const t = getDict(locale);
  const [attempts, saved] = await Promise.all([listMyAttempts(user.id), savedArticles(user.id)]);
  const now = requestTime();

  const visible = (publishAt: Date | null) => !publishAt || publishAt.getTime() <= now;
  const finished = attempts.filter((a) => a.attempt.status === "graded" && visible(a.resultPublishAt));
  const percents = finished.map((a) => pct(a.attempt.totalScore, a.attempt.maxScore));
  const avg = percents.length ? Math.round(percents.reduce((x, y) => x + y, 0) / percents.length) : null;
  const best = percents.length ? Math.max(...percents) : null;

  return (
    <>
      <PageHero
        title={`${t.dashboard.hello}, ${user.name}`}
        text={t.dashboard.title}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.nav.dashboard }]}
      >
        <Link href={href(locale, "/account")} className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-soft hover:border-primary/40">
          <UserRound className="size-4 text-primary" /> {t.dashboard.editProfile}
        </Link>
      </PageHero>

      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border shadow-soft lg:grid-cols-4">
          <Stat icon={<ClipboardCheck className="size-5" />} label={t.dashboard.taken} value={formatNumber(attempts.length, locale)} />
          <Stat icon={<Percent className="size-5" />} label={t.dashboard.average} value={avg === null ? "—" : `${formatNumber(avg, locale)}%`} />
          <Stat icon={<Medal className="size-5" />} label={t.dashboard.best} value={best === null ? "—" : `${formatNumber(best, locale)}%`} />
          <Stat icon={<Bookmark className="size-5" />} label={t.dashboard.savedCount} value={formatNumber(saved.length, locale)} />
        </div>

        <section>
          <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.dashboard.attempts}</h2>
          {attempts.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
              {t.dashboard.none}{" "}
              <Link href={href(locale, "/exams")} className="font-semibold text-primary">
                {t.home.startExam}
              </Link>
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {attempts.map(({ attempt, title, resultPublishAt }) => {
                const show = attempt.status === "graded" && visible(resultPublishAt);
                const p = pct(attempt.totalScore, attempt.maxScore);
                const status =
                  attempt.status === "in_progress" ? t.exams.continue : attempt.status === "grading" || (attempt.status === "graded" && !show) ? t.dashboard.grading : null;
                return (
                  <li key={attempt.id}>
                    <Link
                      href={href(locale, `/exams/attempt/${attempt.id}`)}
                      className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft transition hover:border-primary/40 sm:p-5"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold group-hover:text-primary">{title}</span>
                        <span className="text-sm text-muted-foreground">{formatDate(attempt.startedAt, locale, true)}</span>
                        {show && (
                          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                            <span className={cn("block h-full rounded-full", p >= 80 ? "bg-success" : p >= 50 ? "bg-primary" : "bg-warning")} style={{ width: `${p}%` }} />
                          </span>
                        )}
                      </span>
                      {show ? (
                        <span className="shrink-0 text-right">
                          <span className="block font-display text-xl tabular-nums text-brand-deep">
                            {formatNumber(attempt.totalScore, locale)}/{formatNumber(attempt.maxScore, locale)}
                          </span>
                          <span className="text-xs text-muted-foreground">{formatNumber(p, locale)}%</span>
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-warning">
                          <Hourglass className="size-3.5" /> {status}
                        </span>
                      )}
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.dashboard.saved}</h2>
          {saved.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.dashboard.noSaved}</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((a) => (
                <ArticleCard key={a.id} a={a} locale={locale} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}
