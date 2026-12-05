import type { Metadata } from "next";
import { Shuffle } from "lucide-react";
import { notFound } from "next/navigation";

import { QuizBuilder } from "@/components/exam/quiz-builder";
import { IconArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { customQuizOptions } from "@/lib/exam/custom";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function PracticeBuilder({ params }: PageProps<"/[lang]/exams/practice">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/exams/practice`);
  const t = getDict(lang);
  const bn = lang === "bn";
  const opts = await customQuizOptions(lang, user.id).catch(() => []);
  return (
    <>
      <PageHero
        title={t.exams.buildQuiz}
        text={t.exams.buildQuizText}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.exams.title, href: href(lang, "/exams") }, { label: t.exams.buildQuiz }]}
        aside={
          <IconArt>
            <Shuffle className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        <QuizBuilder
          locale={lang}
          t={t.exams}
          q={t.quiz}
          rows={opts.map((o) => ({
            ...o,
            levelName: bn ? o.levelBn : (o.levelEn ?? o.levelBn),
            subjectName: bn ? o.subjectBn : (o.subjectEn ?? o.subjectBn),
            chapterName: bn ? o.chapterBn : (o.chapterEn ?? o.chapterBn),
          }))}
        />
      </div>
    </>
  );
}
