import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProgressView } from "@/components/course/progress-view";
import { requireUser } from "@/lib/auth/session";
import { getCourse, getEnrollment } from "@/lib/courses";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { ENG2 } from "@/lib/eng2/kit";

export const metadata: Metadata = { robots: { index: false } };

/** My progress in HSC English 2nd Paper, inside the course player. */
export default async function EnglishProgressPage({ params }: PageProps<"/[lang]/english-2nd/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const self = href(locale, "/english-2nd/progress");
  const user = await requireUser(locale, self);
  const row = await getCourse(ENG2.kit.slug).catch(() => null);
  if (!row) notFound();
  const enrollment = await getEnrollment(user.id, row.course.id);
  if (!enrollment) redirect(href(locale, `/courses/${ENG2.kit.slug}`));
  const t = getDict(locale);
  const L = ENG2.labels(locale);
  return <CourseColumns course={ENG2} locale={locale}><ProgressView locale={locale} userId={user.id} course={row.course} enrollment={enrollment} crumbs={[{ label: L.title, href: href(locale, "/english-2nd") }, { label: t.courses.myProgress }]} /></CourseColumns>;
}
