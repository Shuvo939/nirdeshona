import type { Metadata } from "next";
import { Shuffle } from "@/components/icons";
import { notFound } from "next/navigation";

import { QuizBuilder } from "@/components/exam/quiz-builder";
import { IconArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { customQuizOptions } from "@/lib/exam/custom";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myClass } from "@/lib/prefs";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function PracticeBuilder({ params, searchParams }: PageProps<"/[lang]/exams/practice">) {
  const { lang } = await params;
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/exams/practice`);
  const t = getDict(lang);
  const bn = lang === "bn";
  const [opts, mine] = await Promise.all([customQuizOptions(lang, user.id).catch(() => []), myClass(user.id).catch(() => null)]);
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
          initial={{ subject: one(sp.subject), chapter: one(sp.chapter), source: sp.source === "board" ? "board" : undefined }}
          mine={mine}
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
