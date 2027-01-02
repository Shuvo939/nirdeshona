import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Award, CheckCircle2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ExamFinalizing } from "@/components/exam/finalizing";
import { ExamResult } from "@/components/exam/exam-result";
import { ExamRunner } from "@/components/exam/exam-runner";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { completeLesson, getCourse, getCurriculum, getEnrollment } from "@/lib/courses";
import { isExamOpen } from "@/lib/exam/service";
import { ownMarking } from "@/lib/exam/own-mark";
import { waitingCost } from "@/lib/exam/payer";
import { creditText } from "@/lib/i18n/credits";
import { getAttemptView, resultBefore } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { site } from "@/config/site";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/*
 * A course quiz taken inside the course: same runner and result as the exam section, but the
 * learner stays under /courses/…, and passing completes the lesson on the spot.
 */
export default async function CourseQuizPage({ params }: PageProps<"/[lang]/courses/[slug]/learn/[lessonId]/quiz/[attemptId]">) {
  const { lang, slug, lessonId, attemptId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(lessonId) || !/^[0-9a-f-]{36}$/.test(attemptId)) notFound();
  const lessonHref = href(lang, `/courses/${slug}/learn/${lessonId}`);
  const user = await requireUser(lang, `${lessonHref}/quiz/${attemptId}`);
  const row = await getCourse(decodeURIComponent(slug)).catch(() => null);
  if (!row) notFound();
  const { course } = row;
  const curriculum = await getCurriculum(course.id);
  const lessons = curriculum.flatMap((m) => m.lessons);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  const lesson = lessons[idx];
  if (!lesson || lesson.kind !== "quiz" || !lesson.examId) notFound();

  const view = await getAttemptView(attemptId, user.id);
  if (!view || view.exam.id !== lesson.examId) notFound();
  const t = getDict(lang);
  const stems = Object.fromEntries(view.questions.map((q) => [q.id, <Markdown key={q.id} className="prose-nd" math>{q.stem}</Markdown>]));
  const parents = Object.fromEntries(view.questions.filter((q) => q.parentStem).map((q) => [q.parentId!, <Markdown key={q.parentId!} className="prose-nd" math>{q.parentStem!}</Markdown>]));

  const strip = (
    <div className="border-b border-border bg-secondary/40">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm">
        <Link href={lessonHref} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-primary">
          <ArrowLeft className="size-4" /> {t.courses.backToLesson}
        </Link>
        <span className="min-w-0 truncate text-muted-foreground">
          · {course.title} · {lesson.title}
        </span>
      </div>
    </div>
  );

  if (view.finalizing) {
    return (
      <>
        {strip}
        <ExamFinalizing title={view.exam.title} t={t.exams} />
      </>
    );
  }

  if (view.running) {
    return (
      <>
        {strip}
        <ExamRunner
          locale={lang}
          t={t.exams}
          attemptId={view.attempt.id}
          title={view.exam.title}
          live={view.exam.mode === "live"}
          back={lessonHref}
          negative={view.negative}
          locked={view.attempt.layout.locked}
          expiresAt={view.attempt.expiresAt.toISOString()}
          serverNow={view.serverNow}
          questions={view.questions.map(({ id, type, stem, display, marks, partLabel, parentId, options, choices, response, timeSpentMs, flagged, language }) => ({ id, type, stem, display, marks, partLabel, parentId, options, choices, response, timeSpentMs, flagged, language }))}
          stems={stems}
          parents={parents}
        />
      </>
    );
  }

  // Results held back until a set time (same as the exam's own page).
  if (view.resultsHidden) {
    return (
      <>
        {strip}
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl text-brand-deep">{view.exam.title}</h1>
          <p className="mt-4 rounded-3xl border border-border bg-card p-6">
            {t.exams.resultsOn} {formatDate(view.exam.resultPublishAt!, lang, true)}
          </p>
        </div>
      </>
    );
  }

  // Finished: passing completes the lesson right here (the server checks the score again).
  const pct = view.attempt.maxScore > 0 ? Math.round((Math.max(0, view.attempt.totalScore) / view.attempt.maxScore) * 100) : 0;
  const graded = view.attempt.status === "graded";
  const enrolled = !!(await getEnrollment(user.id, course.id));
  const done = graded && !view.attempt.ownAi && enrolled && pct >= course.passPercent ? await completeLesson(user.id, lesson.id, { staff: roleAtLeast(user.role, "teacher") }) : null;
  const unpaid = view.questions.filter((q) => q.status === "waiting").length;
  const mark = await waitingCost(view.attempt, unpaid).catch(() => null);
  const own = await ownMarking(view.attempt, unpaid).catch(() => null);
  const before = view.attempt.status === "graded" && view.attempt.attemptNo > 1 ? await resultBefore(view.attempt).catch(() => null) : null;
  const next = lessons[idx + 1];
  const canRetake = isExamOpen(view.exam) && (!view.exam.maxAttempts || view.attempt.attemptNo < view.exam.maxAttempts);

  return (
    <>
      {strip}
      <div className="mx-auto max-w-5xl px-4 pt-6">
        {!graded ? (
          <p className="rounded-3xl border border-border bg-card p-5 text-center shadow-soft">{unpaid ? creditText(lang).waitLesson : t.courses.quizGrading}</p>
        ) : done?.ok ? (
          <div className="hero-pattern flex flex-col items-start gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center">
            {done.courseDone ? <Award className="size-10 shrink-0 text-accent" /> : <CheckCircle2 className="size-10 shrink-0 text-accent" />}
            <p className="flex-1 font-display text-xl">{done.courseDone ? t.courses.congrats : t.courses.quizPassedDone}</p>
            {done.courseDone && done.serial ? (
              <Link href={href(lang, `/certificates/${done.serial}`)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent">
                {t.courses.viewCertificate}
              </Link>
            ) : next ? (
              <Link href={href(lang, `/courses/${course.slug}/learn/${next.id}`)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent">
                {t.courses.next} <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </div>
        ) : (
          <p className="rounded-3xl border border-warning/40 bg-warning-soft p-5 text-warning">
            {view.attempt.ownAi && pct >= course.passPercent ? (
              creditText(lang).ownMarkedLesson
            ) : (
              <>
                {t.courses.quizPass.replace("{pct}", formatNumber(course.passPercent, lang))} {t.courses.lastScore}: <b>{formatNumber(pct, lang)}%</b>
              </>
            )}
          </p>
        )}
      </div>
      <ExamResult
        locale={lang}
        view={view}
        stems={stems}
        parents={parents}
        extras={{ mark, own, before, shareUrl: `${site.url}/${lang}/courses/${slug}`, rank: null, leaders: [], avgPct: null, bestPct: null, rates: {}, retakeHref: canRetake ? lessonHref : null, loginHref: `/${lang}/login`, userId: user.id, candidate: { name: user.name, username: user.username }, url: `${site.url}/${lang}/courses/${slug}` }}
      />
    </>
  );
}
