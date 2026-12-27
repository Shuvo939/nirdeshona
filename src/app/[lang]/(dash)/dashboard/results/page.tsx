import type { Metadata } from "next";
import { BarChart3, Bookmark, CheckCircle2, ClipboardList, Shuffle, Trophy } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { StatCard } from "@/components/dashboard/parts";
import { ResultsList } from "@/components/dashboard/results-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { counted, pctOf } from "@/lib/exam/results-view";
import { listMyAttempts, resultParts } from "@/lib/exam/view";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { resultsText } from "@/lib/i18n/results";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyResultsPage({ params }: PageProps<"/[lang]/dashboard/results">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/results`);
  const t = getDict(lang);
  const rows = await listMyAttempts(user.id);
  const now = requestTime();
  const open = (at: Date | null) => !at || at.getTime() <= now;
  // Unpublished results: nothing about them is read, so nothing can leak.
  const parts = await resultParts(rows.filter((r) => r.attempt.status !== "in_progress" && open(r.resultPublishAt)).map((r) => r.attempt.id)).catch(() => new Map() as Awaited<ReturnType<typeof resultParts>>);
  const items = rows.map(({ attempt, title, slug, resultPublishAt, passMarks, examStatus, incomplete, mode, custom }) => ({
    id: attempt.id,
    title,
    slug,
    status: attempt.status,
    kind: custom ? ("own" as const) : mode === "live" ? ("live" as const) : ("practice" as const),
    counts: parts.get(attempt.id)?.counts ?? null,
    subjects: (parts.get(attempt.id)?.subjects ?? []).map((s) => ({ id: s.id, name: lang === "bn" ? s.bn : (s.en ?? s.bn), score: s.score, max: s.max })),
    incomplete,
    // A score that isn't published yet never reaches the browser.
    score: open(resultPublishAt) ? attempt.totalScore : 0,
    max: attempt.maxScore,
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: attempt.submittedAt?.toISOString() ?? null,
    attemptNo: attempt.attemptNo,
    passMarks,
    visible: open(resultPublishAt),
    canRetake: examStatus === "open",
  }));
  const graded = items.filter(counted);
  const pcts = graded.map(pctOf);
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  const best = pcts.length ? Math.max(...pcts) : null;
  const passed = graded.filter((i) => i.passMarks != null && i.score >= i.passMarks).length;
  const n = (v: number) => formatNumber(v, lang);

  return (
    <>
      <PageHero title={t.dashboard.attempts} text={t.dashboard.pages.resultsText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.results }]}>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={href(lang, "/exams/practice")} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft">
            <Shuffle className="size-4" /> {t.exams.buildQuiz}
          </Link>
          <Link href={href(lang, "/dashboard/saved?tab=questions")} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-soft">
            <Bookmark className="size-4" /> {t.exams.savedQuestions}
          </Link>
        </div>
      </PageHero>
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={<ClipboardList className="size-5" />} tint="tint-violet" label={t.dashboard.taken} value={n(items.length)} />
          <StatCard icon={<BarChart3 className="size-5" />} tint="tint-blue" label={t.dashboard.average} value={avg === null ? "—" : `${n(avg)}%`} />
          <StatCard icon={<Trophy className="size-5" />} tint="tint-amber" label={t.dashboard.best} value={best === null ? "—" : `${n(best)}%`} />
          <StatCard icon={<CheckCircle2 className="size-5" />} tint="tint-green" label={t.dash.results.passedCount} value={n(passed)} />
        </div>
        <ResultsList
          items={items}
          locale={lang}
          now={now}
          text={resultsText(lang)}
          labels={{
            ...t.dash.results,
            // The same words as on the result itself.
            excellent: t.exams.gradeLabels[0],
            good: t.exams.gradeLabels[1],
            fair: t.exams.gradeLabels[2],
            practice: t.exams.gradeLabels[3],
            all: t.dashboard.pages.all,
            gradedTab: lang === "bn" ? "ফল প্রকাশিত" : "Results out",
            openTab: lang === "bn" ? "চলমান / মূল্যায়ন" : "In progress / grading",
            empty: t.dashboard.none,
            examCta: t.dashboard.actions.exam,
          }}
        />
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}
