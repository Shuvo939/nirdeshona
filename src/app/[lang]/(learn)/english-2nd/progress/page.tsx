import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProgressView } from "@/components/course/progress-view";
import { kitContent } from "@/lib/course-kit/all";
import { requireUser } from "@/lib/auth/session";
import { getCourse, getEnrollment } from "@/lib/courses";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** My progress in HSC English 2nd Paper, inside the course player. */
export default async function EnglishProgressPage({ params }: PageProps<"/[lang]/english-2nd/progress">) {
  const { lang } = await params;
  const course = await kitContent("eng2");
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const self = href(locale, "/english-2nd/progress");
  const user = await requireUser(locale, self);
  const row = await getCourse(course.kit.slug).catch(() => null);
  if (!row) notFound();
  const enrollment = await getEnrollment(user.id, row.course.id);
  if (!enrollment) redirect(href(locale, `/courses/${course.kit.slug}`));
  return <CourseColumns course={course} locale={locale}><ProgressView locale={locale} userId={user.id} course={row.course} enrollment={enrollment} /></CourseColumns>;
}
