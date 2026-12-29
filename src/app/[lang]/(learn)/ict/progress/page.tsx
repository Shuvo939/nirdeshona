import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProgressView } from "@/components/course/progress-view";
import { requireUser } from "@/lib/auth/session";
import { getCourse, getEnrollment } from "@/lib/courses";
import { ICT_COURSE_SLUG } from "@/lib/ict/course-rows";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { ICT } from "@/lib/ict/kit";

export const metadata: Metadata = { robots: { index: false } };

/** My progress in HSC ICT, inside the course player. */
export default async function IctProgressPage({ params }: PageProps<"/[lang]/ict/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const self = href(locale, "/ict/progress");
  const user = await requireUser(locale, self);
  const row = await getCourse(ICT_COURSE_SLUG).catch(() => null);
  if (!row) notFound();
  const enrollment = await getEnrollment(user.id, row.course.id);
  if (!enrollment) redirect(href(locale, `/courses/${ICT_COURSE_SLUG}`));
  const t = getDict(locale);
  const L = t.ict;
  return <CourseColumns course={ICT} locale={locale}><ProgressView locale={locale} userId={user.id} course={row.course} enrollment={enrollment} crumbs={[{ label: L.title, href: href(locale, "/ict") }, { label: t.courses.myProgress }]} /></CourseColumns>;
}
