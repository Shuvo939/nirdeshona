import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ExamResult } from "@/components/exam/exam-result";
import { ExamRunner } from "@/components/exam/exam-runner";
import { requireUser } from "@/lib/auth/session";
import { getAttemptView } from "@/lib/exam/view";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function AttemptPage({ params }: PageProps<"/[lang]/exams/attempt/[attemptId]">) {
  const { lang, attemptId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(attemptId)) notFound();
  const user = await requireUser(lang, `/${lang}/exams/attempt/${attemptId}`);
  const view = await getAttemptView(attemptId, user.id);
  if (!view) notFound();
  const t = getDict(lang);

  // Stems are rendered on the server (no Markdown library shipped to the browser).
  const stems = Object.fromEntries(view.questions.map((q) => [q.id, <Markdown key={q.id} className="prose-nd">{q.stem}</Markdown>]));
  const parents = Object.fromEntries(
    view.questions.filter((q) => q.parentStem).map((q) => [q.parentId!, <Markdown key={q.parentId!} className="prose-nd">{q.parentStem!}</Markdown>]),
  );

  if (view.running) {
    return (
      <ExamRunner
        locale={lang}
        t={t.exams}
        attemptId={view.attempt.id}
        title={view.exam.title}
        live={view.exam.mode === "live"}
        expiresAt={view.attempt.expiresAt.toISOString()}
        serverNow={view.serverNow}
        questions={view.questions.map(({ id, type, marks, partLabel, parentId, options, choices, response }) => ({ id, type, marks, partLabel, parentId, options, choices, response }))}
        stems={stems}
        parents={parents}
      />
    );
  }

  // Live exams can hold results back until a set time.
  if (view.resultsHidden) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-brand-deep">{view.exam.title}</h1>
        <p className="mt-4 rounded-3xl border border-border bg-card p-6">
          {t.exams.resultsOn} {formatDate(view.exam.resultPublishAt!, lang, true)}
        </p>
      </div>
    );
  }

  return <ExamResult locale={lang} view={view} stems={stems} parents={parents} />;
}
