import { FlaskConical, Hammer, TriangleAlert } from "@/components/icons";

import { Blocks } from "@/components/course-kit/blocks";
import { LessonLeft, PracticeWatch } from "@/components/course-kit/left";
import { LessonDone } from "@/components/course-kit/lesson-client";
import { LessonTests } from "@/components/course-kit/lesson-tests";
import { M } from "@/components/course-kit/maths-text";
import { LessonVideo } from "@/components/course-kit/lesson-video";
import { TutorButton } from "./tutor-button";
import Link from "@/components/ui/link";
import { findIn, lessonKeyIn, rowKeyIn, type KitContent } from "@/lib/course-kit/content";
import { pageFacts } from "@/lib/course-kit/facts";
import { videoEmbed } from "@/lib/courses/video";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** The body of a lesson (everything after the objectives): rendered in the page, or for a Pro learner by the server action. */
export async function LessonBody({ course, chapterSlug, lessonSlug, locale }: { course: KitContent; chapterSlug: string; lessonSlug: string; locale: Locale }) {
  const f = findIn(course, chapterSlug, lessonSlug);
  if (!f) return null;
  const { chapter: c } = f;
  const lang = locale;
  const L = course.labels(locale);
  const base = href(locale, course.kit.path);
  const key = lessonKeyIn(course.kit, c, f.lesson);
  const [l, checks, board, facts] = await Promise.all([course.lesson(key), course.checks(key), course.board(key), pageFacts(course.kit.id)]);
  const video = videoEmbed(facts?.lessons[rowKeyIn(course.kit, c, f.lesson)]?.video);
  return (
    <>
          {video && <LessonVideo video={video} title={f.lesson.title} />}
          <PracticeWatch lesson={key}>
            <Blocks blocks={l.blocks} locale={lang} L={L} lesson={key} />
          </PracticeWatch>

          {l.mistakes && l.mistakes.length > 0 && (
            <section className="rounded-3xl border border-danger/25 bg-danger-soft/50 p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-bold">
                <TriangleAlert className="size-4" /> {L.mistakes}
              </h2>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[15px]">
                {l.mistakes.map((m) => (
                  <li key={m}>
                    <M>{m}</M>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {l.task && (
            <section className="rounded-3xl bg-foreground p-4 text-background sm:p-5">
              <h2 className="flex items-center gap-2 font-bold">
                <Hammer className="size-4" /> {L.task}: {l.task.title}
              </h2>
              {l.task.md.includes("```") ? (
                l.task.md.split(/```\w*\n([\s\S]*?)```/).map((part, k) =>
                  k % 2 ? (
                    <pre key={k} className="my-2 w-fit rounded-xl bg-background/10 px-4 py-2.5 font-mono text-[15px] leading-relaxed">{part.trimEnd()}</pre>
                  ) : (
                    <p key={k} className="mt-1 text-[15px] leading-relaxed opacity-90"><M>{part.trim()}</M></p>
                  ),
                )
              ) : (
                <p className="mt-1 text-[15px] leading-relaxed opacity-90">
                  <M>{l.task.md}</M>
                </p>
              )}
              {l.task.lab && (
                <Link href={`${base}/lab/${l.task.lab}`} className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold text-foreground">
                  <FlaskConical className="size-4" /> {L.openLab}: {L.labNames[l.task.lab]}
                </Link>
              )}
            </section>
          )}

          <LessonTests checks={checks} lesson={key} board={board} L={L} locale={lang} />

          <LessonLeft lesson={key} T={L.left} locale={lang} />

          <div className="flex flex-wrap items-center gap-2">
            <LessonDone lesson={key} L={L} />
            <TutorButton label={L.askDisha} className="bg-muted text-foreground" />
          </div>
    </>
  );
}
