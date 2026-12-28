import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { ToolView } from "@/components/study/kit/tool-view";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { deskData } from "@/lib/study/desk";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/quiz-maker">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.quizMaker;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/quiz-maker`, languages: { bn: "/bn/study/quiz-maker", en: "/en/study/quiz-maker" } } };
}

export default async function QuizMakerPage({ params, searchParams }: PageProps<"/[lang]/study/quiz-maker">) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.quizMaker;
  const user = await getSessionUser();
  const data = await deskData("quiz", lang, user?.id ?? null, { run: typeof sp.run === "string" ? sp.run : undefined });
  return (
    <ToolShell lang={lang} tool="quiz" title={L.title} text={L.text} history={user ? "quiz" : undefined} keeps={data.keeps}>
      <ToolView data={data} />
    </ToolShell>
  );
}
