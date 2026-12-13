import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { QuizBlock } from "@/components/exam/quiz-block";
import { site } from "@/config/site";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { quizBySlug } from "@/lib/quiz";

// No user data on this page, so it is cached like an article and refreshed every few minutes.
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export const metadata: Metadata = { robots: { index: false, follow: true } };

/** A practice exam's quiz for other websites: <iframe src="https://nirdeshona.com/bn/embed/quiz/<slug>">. */
export default async function EmbedQuizPage({ params }: PageProps<"/[lang]/embed/quiz/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const q = await quizBySlug(decodeURIComponent(slug)).catch(() => null);
  if (!q) notFound();
  const stems = Object.fromEntries(Object.entries(q.stems).map(([id, md]) => [id, <Markdown key={id} className="prose-nd" math>{md}</Markdown>]));
  return (
    <div className="mx-auto max-w-3xl [&>section]:my-0">
      <QuizBlock quiz={q.quiz} stems={stems} labels={getDict(lang).exams.quiz} fullHref={`${site.url}/${lang}/exams/${q.quiz.slug}`} external digits={lang} />
    </div>
  );
}
