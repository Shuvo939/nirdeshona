import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { BuiltinLessonForm, LessonForm } from "@/components/admin/forms/lesson-form";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import { getCourseAdmin, getLessonAdmin, quizExamOptions } from "@/lib/admin/queries";
import { canEditCourse } from "@/lib/auth/ownership";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Lesson" };

const UUID = /^[0-9a-f-]{36}$/;

export default async function EditLesson({ params }: PageProps<"/[lang]/admin/courses/[id]/lessons/[lessonId]">) {
  const { lang, id, lessonId } = await params;
  if (!isLocale(lang) || !UUID.test(id) || !UUID.test(lessonId)) notFound();
  const user = await requireRole(lang, "teacher");
  if (!(await canEditCourse(user, id))) notFound();
  const [data, lesson, exams] = await Promise.all([getCourseAdmin(id), getLessonAdmin(lessonId), quizExamOptions()]);
  if (!data || !lesson || lesson.courseId !== id) notFound();
  const back = `/${lang}/admin/courses/${id}`;
  return (
    <>
      <AdminHeader
        title="Edit lesson"
        text={data.course.title}
        action={
          <span className="flex gap-2">
            <Link href={`/${data.course.locale}/courses/${data.course.slug}/learn/${lesson.id}`} target="_blank" className={btnGhost}>
              Preview
            </Link>
            <Link href={back} className={btnGhost}>
              ← Back to course
            </Link>
          </span>
        }
      />
      {lesson.builtinKey ? <BuiltinLessonForm lesson={lesson} back={back} /> : <LessonForm lesson={lesson} modules={data.modules.map((m) => ({ id: m.id, title: m.title }))} exams={exams} back={back} />}
    </>
  );
}
