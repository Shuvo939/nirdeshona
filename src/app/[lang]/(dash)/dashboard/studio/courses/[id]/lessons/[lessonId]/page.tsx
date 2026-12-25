import type { Metadata } from "next";
import { ArrowUpRight } from "@/components/icons";
import { notFound } from "next/navigation";

import { StudioLessonForm } from "@/components/studio/course-editor";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { quizExamsFor, studioCourse, studioLesson } from "@/lib/studio/courses";
import { requireTeacher } from "@/lib/studio/guard";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/;

/** Studio → one lesson of my course. */
export default async function StudioLesson({ params }: PageProps<"/[lang]/dashboard/studio/courses/[id]/lessons/[lessonId]">) {
  const { lang, id, lessonId } = await params;
  if (!isLocale(lang) || !UUID.test(id) || !UUID.test(lessonId)) notFound();
  const back = `/${lang}/dashboard/studio/courses/${id}`;
  const user = await requireTeacher(lang, `${back}/lessons/${lessonId}`);
  const [data, lesson, exams] = await Promise.all([studioCourse(user, id), studioLesson(user, id, lessonId), quizExamsFor(user)]);
  if (!data || !lesson) notFound();
  const t = getDict(lang);
  const C = t.studio.cs;
  return (
    <>
      <PageHero
        compact
        title={lesson.title}
        crumbs={[{ label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: data.course.title, href: back }, { label: C.lesson }]}
        actions={
          <Link href={`/${data.course.locale}/courses/${data.course.slug}/learn/${lesson.id}`} className="inline-flex h-10 items-center gap-1 rounded-full bg-card px-3.5 text-sm font-semibold shadow-soft hover:bg-muted">
            {C.preview} <ArrowUpRight className="size-3.5" />
          </Link>
        }
      >
        <p className="mt-1 text-sm text-muted-foreground">{data.course.title}</p>
      </PageHero>
      <div className="px-4 lg:px-0">
        <StudioLessonForm
          key={lesson.id}
          L={C}
          locale={lang}
          back={back}
          exams={exams}
          modules={data.modules.map((m) => ({ id: m.id, title: m.title }))}
          lesson={{ ...lesson, resources: (lesson.resources ?? []) as { title: string; key?: string; url?: string }[] }}
        />
      </div>
    </>
  );
}
