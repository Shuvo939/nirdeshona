import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProgressView } from "@/components/course/progress-view";
import { requireUser } from "@/lib/auth/session";
import { getCourse, getEnrollment } from "@/lib/courses";
import { KITS } from "@/lib/course-kit/kit";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";
import { kitContent } from "@/lib/course-kit/all";

export const metadata: Metadata = { robots: { index: false } };

/** My progress in HSC ICT, inside the course player. */
export default async function IctProgressPage({ params }: PageProps<"/[lang]/ict/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const self = href(locale, "/ict/progress");
  const user = await requireUser(locale, self);
  const row = await getCourse(KITS.ict.slug).catch(() => null);
  if (!row) notFound();
  const enrollment = await getEnrollment(user.id, row.course.id);
  if (!enrollment) redirect(href(locale, `/courses/${KITS.ict.slug}`));
  return <CourseColumns course={await kitContent("ict")} locale={locale}><ProgressView locale={locale} userId={user.id} course={row.course} enrollment={enrollment} /></CourseColumns>;
}
