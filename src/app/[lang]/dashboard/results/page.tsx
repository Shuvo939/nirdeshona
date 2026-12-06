import type { Metadata } from "next";
import { Bookmark, Shuffle } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AttemptList, EmptyBox } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { listMyAttempts } from "@/lib/exam/view";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const FILTERS = ["all", "graded", "open"] as const;

export default async function MyResultsPage({ params, searchParams }: PageProps<"/[lang]/dashboard/results">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/results`);
  const t = getDict(lang);
  const f = (await searchParams).show;
  const show = (FILTERS as readonly string[]).includes(String(f)) ? (f as (typeof FILTERS)[number]) : "all";
  const rows = await listMyAttempts(user.id);
  const now = requestTime();
  const items = rows.map(({ attempt, title, resultPublishAt }) => ({
    id: attempt.id,
    title,
    status: attempt.status,
    score: attempt.totalScore,
    max: attempt.maxScore,
    startedAt: attempt.startedAt,
    visible: !resultPublishAt || resultPublishAt.getTime() <= now,
  }));
  const graded = items.filter((i) => i.status === "graded" && i.visible);
  const pcts = graded.map((i) => (i.max ? Math.round((i.score / i.max) * 100) : 0));
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  const best = pcts.length ? Math.max(...pcts) : null;
  const list = show === "graded" ? graded : show === "open" ? items.filter((i) => !(i.status === "graded" && i.visible)) : items;
  const n = (v: number) => formatNumber(v, lang);
  const labels = { all: t.dashboard.pages.all, graded: lang === "bn" ? "ফল প্রকাশিত" : "Results out", open: lang === "bn" ? "চলমান / মূল্যায়ন" : "In progress / grading" };

  return (
    <>
      <PageHero title={t.dashboard.attempts} text={t.dashboard.pages.resultsText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.results }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-6">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              [t.dashboard.taken, n(items.length)],
              [t.dashboard.average, avg === null ? "—" : `${n(avg)}%`],
              [t.dashboard.best, best === null ? "—" : `${n(best)}%`],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="rounded-2xl border border-border bg-card p-3 text-center shadow-soft">
              <span className="block text-2xl font-bold tabular-nums">{v}</span>
              <span className="block truncate text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={href(lang, "/exams/practice")} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            <Shuffle className="size-4" /> {t.exams.buildQuiz}
          </Link>
          <Link href={href(lang, "/exams/saved")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
            <Bookmark className="size-4" /> {t.exams.savedQuestions}
          </Link>
        </div>
        <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {FILTERS.map((x) => (
            <Link
              key={x}
              href={x === "all" ? href(lang, "/dashboard/results") : `${href(lang, "/dashboard/results")}?show=${x}`}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium", show === x ? "bg-foreground text-background" : "border border-border bg-card hover:border-foreground/30")}
            >
              {labels[x]}
            </Link>
          ))}
        </div>
        {list.length === 0 ? (
          <EmptyBox>
            {t.dashboard.none}{" "}
            <Link href={href(lang, "/exams")} className="font-semibold underline">
              {t.home.startExam}
            </Link>
          </EmptyBox>
        ) : (
          <AttemptList items={list} locale={lang} labels={{ continue: t.exams.continue, grading: t.dashboard.grading }} />
        )}
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}
