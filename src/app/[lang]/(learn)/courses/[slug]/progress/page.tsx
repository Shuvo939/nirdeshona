import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { CourseTopBar } from "@/components/course/course-top-bar";
import { ProgressView } from "@/components/course/progress-view";
import { HeaderAccount } from "@/components/layout/header-account";
import { requireUser } from "@/lib/auth/session";
import { completedLessonIds, getCurriculum, getCourse, getEnrollment } from "@/lib/courses";
import { lockedLessons } from "@/lib/courses/gating";
import { SideShell } from "@/components/ui/side-shell";
import { CurriculumList } from "@/components/course/curriculum-list";
import { CurriculumSearch } from "@/components/course/player-client";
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
  const [curriculum, done] = await Promise.all([getCurriculum(course.id), completedLessonIds(user.id, course.id)]);
  const t = getDict(locale);
  const { headerKit } = await import("@/components/layout/header");
  const { accountLabels } = await headerKit(locale);
  return (
    <>
      <CourseTopBar title={course.title} fallback={href(locale, `/courses/${course.slug}`)} labels={{ back: t.courses.back, share: t.courses.share, copied: t.courses.copied }} account={<HeaderAccount locale={locale} labels={accountLabels} />} />
      <SideShell
        label={t.courses.contents}
        sidebar={
          <div className="-mx-3 -my-4">
            <CurriculumSearch placeholder={t.courses.searchLessons} empty={t.courses.noLessonMatch}>
              <CurriculumList curriculum={curriculum} current={null} here={enrollment.lastLessonId} done={done} locked={course.sequential ? lockedLessons(curriculum.flatMap((m) => m.lessons), done) : new Set()} learn={(id) => href(locale, `/courses/${course.slug}/learn/${id}`)} locale={locale} />
            </CurriculumSearch>
          </div>
        }
      >
        <main id="main" className="course-ui flex-1 pb-12">
          <ProgressView locale={locale} userId={user.id} course={course} enrollment={enrollment} />
        </main>
      </SideShell>
    </>
  );
}
