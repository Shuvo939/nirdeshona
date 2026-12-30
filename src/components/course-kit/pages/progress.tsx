import { notFound, redirect } from "next/navigation";

import { CourseColumns } from "@/components/course-kit/course-right";
import { ProgressView } from "@/components/course/progress-view";
import { requireUser } from "@/lib/auth/session";
import type { KitContent } from "@/lib/course-kit/content";
import { getCourse, getEnrollment } from "@/lib/courses";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** The learner's own progress, inside the course player. */
export async function KitProgress({ course, lang }: { course: KitContent; lang: Locale }) {
  const user = await requireUser(lang, href(lang, `${course.kit.path}/progress`));
  const row = await getCourse(course.kit.slug).catch(() => null);
  if (!row) notFound();
  const enrollment = await getEnrollment(user.id, row.course.id);
  if (!enrollment) redirect(href(lang, `/courses/${course.kit.slug}`));
  return (
    <CourseColumns course={course} locale={lang}>
      <ProgressView locale={lang} userId={user.id} course={row.course} enrollment={enrollment} />
    </CourseColumns>
  );
}
