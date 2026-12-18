import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudioCourseForm } from "@/components/studio/course-editor";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioCurriculum } from "@/lib/studio";
import { requireTeacher } from "@/lib/studio/guard";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Studio → new course (teachers): saved as a draft, then the curriculum opens. */
export default async function NewStudioCourse({ params }: PageProps<"/[lang]/dashboard/studio/courses/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireTeacher(lang, `/${lang}/dashboard/studio/courses/new`);
  const t = getDict(lang);
  const C = t.studio.cs;
  const base = `/${lang}/dashboard/studio/courses`;
  return (
    <>
      <PageHero compact title={C.new} text={C.newText} crumbs={[{ label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: C.title, href: base }, { label: C.new }]} />
      <div className="px-4 lg:px-0">
        <StudioCourseForm L={C} levels={await studioCurriculum(lang)} base={base} locale={lang} />
      </div>
    </>
  );
}
