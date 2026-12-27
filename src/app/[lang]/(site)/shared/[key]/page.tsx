import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ListChecks, PenLine } from "@/components/icons";
import { Challenge } from "@/components/study/quiz/challenge";
import { WritingResult } from "@/components/study/writing/result";
import Link from "@/components/ui/link";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { sharedRun } from "@/lib/study/runs";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/shared/[key]">): Promise<Metadata> {
  const { lang, key } = await params;
  if (!isLocale(lang)) return {};
  const run = await sharedRun(key);
  const T = toolText(lang).shared;
  // Personal study work: for whoever has the link, never for search engines.
  return { title: run ? `${run.tool === "quiz" ? T.quizTitle : T.title}: ${run.title}` : T.title, robots: { index: false, follow: false } };
}

/** One result of a study tool that its owner shared by link (lib/study/runs). No name, no source text. */
export default async function SharedPage({ params }: PageProps<"/[lang]/shared/[key]">) {
  const { lang, key } = await params;
  if (!isLocale(lang)) notFound();
  const run = await sharedRun(key);
  if (!run) notFound();
  const T = toolText(lang).shared;
  const quiz = run.tool === "quiz";
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <p className="text-sm text-muted-foreground">{quiz ? T.quizTitle : T.title}</p>
      <h1 className="mt-1 text-xl font-bold leading-snug sm:text-2xl">{run.title}</h1>
      <div className="mt-5">
        {run.tool === "quiz" ? (
          <Challenge lang={lang} questions={run.result.questions} text={T.quizText.replace("{n}", formatNumber(run.result.questions.length, lang))} />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">{run.tool === "writing" ? T.writingText : T.pdfText}</p>
            {run.tool === "writing" ? (
              <WritingResult lang={lang} run={run} />
            ) : (
              <section className="rounded-3xl bg-card p-5 shadow-soft">
                <Markdown>{run.result.answer}</Markdown>
              </section>
            )}
          </>
        )}
      </div>
      <Link href={href(lang, run.tool === "writing" ? "/study/writing" : "/study/quiz-maker")} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-muted px-6 py-2 text-sm font-semibold hover:bg-border/70">
        {run.tool === "writing" ? <PenLine className="size-4" /> : <ListChecks className="size-4" />} {run.tool === "writing" ? T.tryWriting : T.try}
      </Link>
    </div>
  );
}
