import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { StudioExamForm } from "@/components/studio/exam-editor";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioCurriculum } from "@/lib/studio";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Studio → new exam (teachers). The same action as the console; ownership is the maker's. */
export default async function NewStudioExam({ params }: PageProps<"/[lang]/dashboard/studio/exams/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/studio/exams/new`);
  if (!user.roles.includes("teacher")) redirect(`/${lang}/dashboard/studio`);
  // Teachers enter the e-mailed staff code first, as everywhere staff tools are used.
  if (user.needsCode) redirect(`/${lang}/verify-login?next=${encodeURIComponent(`/${lang}/dashboard/studio/exams/new`)}`);
  const t = getDict(lang);
  const E = t.studio.ed;
  return (
    <>
      <PageHero title={E.newExam} text={E.newExamText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: E.newExam }]} />
      <div className="px-3 sm:px-4 lg:px-0">
        <StudioExamForm L={E} levels={await studioCurriculum(lang)} base={`/${lang}/dashboard/studio/exams`} locale={lang} />
      </div>
    </>
  );
}
