import type { Metadata } from "next";
import { AdSlot } from "@/components/ads/ad-slot";
import { notFound, redirect } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ExamFinalizing } from "@/components/exam/finalizing";
import { ExamResult } from "@/components/exam/exam-result";
import { ExamRunner } from "@/components/exam/exam-runner";
import { GuestSave } from "@/components/exam/guest-save";
import { getSessionUser } from "@/lib/auth/session";
import { currentGuest } from "@/lib/exam/guest";
import { isExamOpen } from "@/lib/exam/service";
import { examStats, leaderboard, questionRates, rankOf } from "@/lib/exam/stats";
import { ownMarking } from "@/lib/exam/own-mark";
import { waitingCost } from "@/lib/exam/payer";
import { getAttemptView, resultBefore } from "@/lib/exam/view";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { site } from "@/config/site";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function AttemptPage({ params }: PageProps<"/[lang]/exams/attempt/[attemptId]">) {
  const { lang, attemptId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(attemptId)) notFound();
  const self = `/${lang}/exams/attempt/${attemptId}`;
  // The signed-in student's attempt, or — for exams open to guests — this browser's guest attempt.
  const user = await getSessionUser();
  let view = user ? await getAttemptView(attemptId, user.id) : null;
  if (!view) {
    const guest = await currentGuest();
    view = guest ? await getAttemptView(attemptId, guest) : null;
  }
  if (!view) {
    if (!user) redirect(`/${lang}/login?next=${encodeURIComponent(self)}`);
    notFound();
  }
  const guestAttempt = !view.attempt.userId;
  const t = getDict(lang);

  // Stems are rendered on the server (no Markdown library shipped to the browser).
  const stems = Object.fromEntries(view.questions.map((q) => [q.id, <Markdown key={q.id} className="prose-nd" math>{q.stem}</Markdown>]));
  const parents = Object.fromEntries(
    view.questions.filter((q) => q.parentStem).map((q) => [q.parentId!, <Markdown key={q.parentId!} className="prose-nd" math>{q.parentStem!}</Markdown>]),
  );

  if (view.finalizing) return <ExamFinalizing title={view.exam.title} t={t.exams} />;

  if (view.running) {
    return (
      <ExamRunner
        locale={lang}
        t={t.exams}
        attemptId={view.attempt.id}
        guest={guestAttempt}
        title={view.exam.title}
        live={view.exam.mode === "live"}
        back={view.exam.custom ? `/${lang}/exams` : `/${lang}/exams/${view.exam.slug}`}
        negative={view.negative}
          locked={view.attempt.layout.locked}
        expiresAt={view.attempt.expiresAt.toISOString()}
        serverNow={view.serverNow}
        questions={view.questions.map(({ id, type, stem, display, marks, partLabel, parentId, options, choices, response, timeSpentMs, flagged, language }) => ({ id, type, stem, display, marks, partLabel, parentId, options, choices, response, timeSpentMs, flagged, language }))}
        stems={stems}
        parents={parents}
      />
    );
  }

  // Live exams can hold results back until a set time.
  if (view.resultsHidden) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl text-brand-deep">{view.exam.title}</h1>
        <p className="mt-4 rounded-3xl border border-border bg-card p-6">
          {t.exams.resultsOn} {formatDate(view.exam.resultPublishAt!, lang, true)}
        </p>
      </div>
    );
  }

  // Rank and leaderboard for public exams once the attempt is fully graded.
  const timeMs = view.attempt.submittedAt ? view.attempt.submittedAt.getTime() - view.attempt.startedAt.getTime() : 0;
  const ranked = !view.exam.custom && view.attempt.status === "graded" && !view.attempt.ownAi && !!view.attempt.userId;
  const waiting = view.questions.filter((q) => q.status === "waiting").length;
  const [rank, leaders, stats, rates, mark, before, own] = await Promise.all([
    ranked ? rankOf(view.exam.id, view.attempt.userId!, view.attempt.totalScore, timeMs).catch(() => null) : null,
    !view.exam.custom ? leaderboard(view.exam.id, 5).catch(() => []) : [],
    !view.exam.custom ? examStats(view.exam.id).catch(() => null) : null,
    !view.exam.custom && view.attempt.status === "graded" ? questionRates(view.exam.id, view.questions.map((q) => q.id)).catch(() => ({})) : {},
    waitingCost(view.attempt, waiting).catch(() => null),
    view.attempt.status === "graded" && view.attempt.attemptNo > 1 ? resultBefore(view.attempt).catch(() => null) : null,
    ownMarking(view.attempt, waiting).catch(() => null),
  ]);
  const canRetake = isExamOpen(view.exam) && !view.exam.custom && (!view.exam.maxAttempts || view.attempt.attemptNo < view.exam.maxAttempts);

  return (
    <>
      {guestAttempt && (
        <GuestSave
          attemptId={view.attempt.id}
          signedIn={!!user}
          loginHref={`/${lang}/login?next=${encodeURIComponent(self)}`}
          pendingWritten={view.attempt.status === "grading"}
          t={t.exams}
        />
      )}
      <ExamResult
      locale={lang}
      view={view}
      stems={stems}
      parents={parents}
      extras={{
        rank,
        leaders,
        avgPct: stats?.avgPct ?? null,
        bestPct: stats?.bestPct ?? null,
        rates,
        retakeHref: canRetake ? `/${lang}/exams/${view.exam.slug}` : view.exam.custom ? `/${lang}/exams/practice` : null,
        loginHref: `/${lang}/login`,
        userId: view.attempt.userId ?? "",
        candidate: !guestAttempt && user ? { name: user.name, username: user.username } : null,
        url: `${site.url}${self}`,
        mark,
        own,
        before,
        shareUrl: `${site.url}/${lang}/exams/${view.exam.custom ? "practice" : view.exam.slug}`,
      }}
    />
      {/* Only here, after the answers are in: never while the exam is running. */}
      <AdSlot slot="result" className="mb-8 px-4" />
    </>
  );
}
