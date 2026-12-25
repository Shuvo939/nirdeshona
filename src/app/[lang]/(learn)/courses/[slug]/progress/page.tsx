import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { CourseTopBar } from "@/components/course/course-top-bar";
import { ProgressView } from "@/components/course/progress-view";
import { HeaderAccount } from "@/components/layout/header-account";
import { requireUser } from "@/lib/auth/session";
import { getCourse, getEnrollment } from "@/lib/courses";
import { builtinHome } from "@/lib/courses/builtin";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** A learner's progress in one course, inside the course's own chrome (no site header or footer). */
export default async function CourseProgressPage({ params }: PageProps<"/[lang]/courses/[slug]/progress">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const row = await getCourse(decodeURIComponent(slug)).catch(() => null);
  if (!row) notFound();
  const { course } = row;
  // A built-in course shows it inside its own player.
  const own = builtinHome(course.builtin);
  if (own) redirect(href(locale, `${own}/progress`));
  const user = await requireUser(locale, href(locale, `/courses/${slug}/progress`));
  const enrollment = await getEnrollment(user.id, course.id);
  if (!enrollment) redirect(href(locale, `/courses/${course.slug}`));
  const t = getDict(locale);
  const { headerKit } = await import("@/components/layout/header");
  const { accountLabels } = await headerKit(locale);
  return (
    <>
      <CourseTopBar title={course.title} fallback={href(locale, `/courses/${course.slug}`)} labels={{ back: t.courses.back, share: t.courses.share, copied: t.courses.copied }} account={<HeaderAccount locale={locale} labels={accountLabels} />} />
      <main id="main" className="course-ui flex-1 pb-12">
        <ProgressView locale={locale} userId={user.id} course={course} enrollment={enrollment} />
      </main>
    </>
  );
}
