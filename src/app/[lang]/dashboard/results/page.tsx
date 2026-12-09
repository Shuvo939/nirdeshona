import type { Metadata } from "next";
import { Bookmark, Shuffle } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ResultsList } from "@/components/dashboard/results-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { listMyAttempts } from "@/lib/exam/view";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyResultsPage({ params }: PageProps<"/[lang]/dashboard/results">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/results`);
  const t = getDict(lang);
  const rows = await listMyAttempts(user.id);
  const now = requestTime();
  const items = rows.map(({ attempt, title, slug, resultPublishAt, passMarks, examStatus }) => ({
    id: attempt.id,
    title,
    slug,
    status: attempt.status,
    score: attempt.totalScore,
    max: attempt.maxScore,
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: attempt.submittedAt?.toISOString() ?? null,
    attemptNo: attempt.attemptNo,
    passMarks,
    visible: !resultPublishAt || resultPublishAt.getTime() <= now,
    canRetake: examStatus === "open",
  }));
  const graded = items.filter((i) => i.status === "graded" && i.visible);
  const pcts = graded.map((i) => (i.max ? Math.round((Math.max(0, i.score) / i.max) * 100) : 0));
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  const best = pcts.length ? Math.max(...pcts) : null;
  const n = (v: number) => formatNumber(v, lang);

  return (
    <>
      <PageHero title={t.dashboard.attempts} text={t.dashboard.pages.resultsText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.results }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-8">
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              [t.dashboard.taken, n(items.length)],
              [t.dashboard.average, avg === null ? "—" : `${n(avg)}%`],
              [t.dashboard.best, best === null ? "—" : `${n(best)}%`],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="rounded-2xl bg-card px-2 py-3.5 text-center shadow-soft">
              <span className="block text-2xl font-bold tabular-nums">{v}</span>
              <span className="block truncate text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link href={href(lang, "/exams/practice")} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
            <Shuffle className="size-4" /> {t.exams.buildQuiz}
          </Link>
          <Link href={href(lang, "/exams/saved")} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-soft hover:bg-muted">
            <Bookmark className="size-4" /> {t.exams.savedQuestions}
          </Link>
        </div>
        <ResultsList
          items={items}
          locale={lang}
          labels={{
            ...t.dash.results,
            all: t.dashboard.pages.all,
            gradedTab: lang === "bn" ? "ফল প্রকাশিত" : "Results out",
            openTab: lang === "bn" ? "চলমান / মূল্যায়ন" : "In progress / grading",
            empty: t.dashboard.none,
          }}
        />
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}
