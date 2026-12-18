import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudioQuestionForm } from "@/components/studio/question-editor";
import { PageHero } from "@/components/ui/page-hero";
import { instructorsPublishQuestions } from "@/lib/auth/capacity";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioCurriculum } from "@/lib/studio";
import { requireTeacher } from "@/lib/studio/guard";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function NewStudioQuestion({ params }: PageProps<"/[lang]/dashboard/studio/questions/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireTeacher(lang, `/${lang}/dashboard/studio/questions/new`);
  const t = getDict(lang);
  const Q = t.studio.q;
  const [levels, canPublish] = await Promise.all([studioCurriculum(lang), instructorsPublishQuestions(user)]);
  return (
    <>
      <PageHero title={Q.newQ} text={Q.newText} crumbs={[{ label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: Q.myQuestions, href: href(lang, "/dashboard/studio/questions") }, { label: Q.newQ }]} />
      <div className="px-3 sm:px-4 lg:px-0">
        <StudioQuestionForm L={Q} levels={levels} base={`/${lang}/dashboard/studio/questions`} canPublish={canPublish} />
      </div>
    </>
  );
}
