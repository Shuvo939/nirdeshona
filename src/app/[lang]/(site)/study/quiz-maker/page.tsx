import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { QuizTool } from "@/components/study/quiz/quiz-tool";
import { getSessionUser } from "@/lib/auth/session";
import { creditsFor } from "@/lib/credits";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { readPrefs } from "@/lib/prefs";
import { getRun } from "@/lib/study/runs";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/quiz-maker">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.quizMaker;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/quiz-maker`, languages: { bn: "/bn/study/quiz-maker", en: "/en/study/quiz-maker" } } };
}

export default async function QuizMakerPage({ params, searchParams }: PageProps<"/[lang]/study/quiz-maker">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.quizMaker;
  const user = await getSessionUser();
  const id = (await searchParams).run;
  const [credits, run, prefs] = user ? await Promise.all([creditsFor(user.id), getRun(user.id, typeof id === "string" ? id : undefined, "quiz"), readPrefs(user.id)]) : [null, null, null];

  return (
    <ToolShell lang={lang} tool="quiz" title={L.title} text={L.text} history={user ? "quiz" : undefined} keeps={prefs?.toolHistory}>
      <QuizTool key={run?.id ?? "new"} lang={lang} text={L.text} userId={user?.id ?? null} credits={credits && { left: credits.left, renewsAt: credits.renewsAt, costs: { 5: credits.prices.quiz5, 10: credits.prices.quiz10 } }} run={run} />
    </ToolShell>
  );
}
