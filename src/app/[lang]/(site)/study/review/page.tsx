import type { Metadata } from "next";
import { Repeat } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { ReviewSession } from "@/components/study/review-session";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dueQuestions, syncCards } from "@/lib/study";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function ReviewPage({ params }: PageProps<"/[lang]/study/review">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/study/review`);
  const t = getDict(lang);
  await syncCards(user.id).catch(() => {});
  const questions = await dueQuestions(user.id, 10);
  if (!questions.length) redirect(`/${lang}/study`);
  return (
    <>
      <PageHero
        title={t.study.title}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.title, href: href(lang, "/study") }, { label: t.study.start }]}
        aside={
          <IconArt>
            <Repeat className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        <ReviewSession questions={questions} locale={lang} t={t.exams} q={t.quiz} s={t.study} />
      </div>
    </>
  );
}
