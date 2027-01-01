import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ExamFinalizing } from "@/components/exam/finalizing";
import { ExamResult } from "@/components/exam/exam-result";
import { ExamRunner } from "@/components/exam/exam-runner";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import Link from "@/components/ui/link";
import { site } from "@/config/site";
import { requireUser } from "@/lib/auth/session";
import { getAttemptView, resultBefore } from "@/lib/exam/view";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { ictBank } from "@/lib/ict/bank";
import { CHECK_SLUG } from "@/lib/ict/chapter-check";
import { kitContent } from "@/lib/course-kit/all";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/*
 * An HSC ICT test taken inside the course: the exam section's runner and result, but the learner
 * never leaves the course player (its header stays, the way back is the course's tests page).
 */
export default async function IctTestAttempt({ params, searchParams }: PageProps<"/[lang]/ict/tests/[attemptId]">) {
  const { lang, attemptId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(attemptId)) notFound();
  // A chapter's test (`?chapter=2`) goes back to that chapter's check and on to the next chapter.
  const { chapter } = await searchParams;
  const { units } = await kitContent("ict", true);
  const at = units.findIndex((c) => String(c.n) === chapter);
  const from = at < 0 ? null : units[at];
  const after = from ? units[at + 1] : null;
  const tests = href(lang, "/ict/tests");
  const back = from ? href(lang, `/ict/${from.slug}/${CHECK_SLUG}`) : tests;
  const user = await requireUser(lang, `${tests}/${attemptId}${from ? `?chapter=${from.n}` : ""}`);
  const [view, bank] = await Promise.all([getAttemptView(attemptId, user.id), ictBank()]);
  // Only this subject's tests open here; anything else has its own page in the exam section.
  if (!view || !bank || view.exam.subjectId !== bank.subjectId) notFound();
  const t = getDict(lang);
  const T = t.ict.testsPage;
  const stems = Object.fromEntries(view.questions.map((q) => [q.id, <Markdown key={q.id} className="prose-nd" math>{q.stem}</Markdown>]));
  const parents = Object.fromEntries(view.questions.filter((q) => q.parentStem).map((q) => [q.parentId!, <Markdown key={q.parentId!} className="prose-nd" math>{q.parentStem!}</Markdown>]));

  if (view.finalizing) return <ExamFinalizing title={view.exam.title} t={t.exams} />;
  if (view.running) {
    return (
      <ExamRunner
        locale={lang}
        t={t.exams}
        attemptId={view.attempt.id}
        title={view.exam.title}
        live={false}
        back={back}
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
  const before = view.attempt.status === "graded" && view.attempt.attemptNo > 1 ? await resultBefore(view.attempt).catch(() => null) : null;
  return (
    <>
      <div className="mx-auto w-full flex max-w-6xl flex-wrap items-center gap-2 px-4 pt-4">
        <Link href={back} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
          <ArrowLeft className="size-4" /> {from ? t.ict.chapterCheck.title.replace("{n}", formatNumber(from.n, lang)) : T.back}
        </Link>
        {after && (
          <Link href={href(lang, `/ict/${after.slug}/${after.lessons[0].slug}`)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-go px-4 text-sm font-semibold text-white">
            {t.ict.chapterCheck.startNext.replace("{n}", formatNumber(after.n, lang))} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      <ExamResult
        locale={lang}
        view={view}
        stems={stems}
        parents={parents}
        extras={{ before, shareUrl: `${site.url}${tests}`, rank: null, leaders: [], avgPct: null, bestPct: null, rates: {}, retakeHref: back, listHref: back, loginHref: `/${lang}/login`, userId: user.id, candidate: { name: user.name, username: user.username }, url: `${site.url}${tests}` }}
      />
    </>
  );
}
