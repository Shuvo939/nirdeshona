import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { WhoseWords } from "@/components/quotes/whose-words";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/quiz">): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  const L = getDict(locale).quotes;
  return { title: `${L.quiz.title} · ${L.space.name}`, description: L.quiz.text, alternates: { canonical: absoluteUrl(locale, "/quotes/quiz"), languages: { bn: "/bn/quotes/quiz", en: "/en/quotes/quiz" } } };
}

/** "Whose words?": guess who said it. Only quotes with a checked source. */
export default async function QuizPage({ params }: PageProps<"/[lang]/quotes/quiz">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).quotes;
  return (
    <QuotesFrame locale={lang} title={L.quiz.title} text={L.quiz.text}>
      <WhoseWords locale={lang} labels={L} />
    </QuotesFrame>
  );
}
