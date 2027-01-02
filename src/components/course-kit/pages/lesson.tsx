import { CourseColumns } from "@/components/course-kit/course-right";
import { BookMarked, Clock, Target } from "@/components/icons";
import { ReadingSize } from "@/components/content/reading-size";
import { Blocks } from "@/components/course-kit/blocks";
import { CourseAd } from "@/components/course-kit/course-ad";
import { BookmarkButton, RevisionBar } from "@/components/course-kit/course-tools";
import { JsonLd } from "@/components/seo/json-ld";
import { placeLd } from "@/lib/course-kit/meta";
import { LessonBar } from "@/components/course-kit/lesson-bar";
import { LessonTalk } from "@/components/course-kit/course-popups";
import { LessonBody } from "@/components/course-kit/lesson-body";
import { DemoEnd, ProGate } from "@/components/course-kit/pro-gate";
import { LikeLessons } from "@/components/course-kit/like-lessons";
import { CHECK_SLUG } from "@/lib/ict/chapter-check";
import Link from "@/components/ui/link";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { byKeyIn, lessonKeyIn, rowKeyIn, type Found, type KitContent } from "@/lib/course-kit/content";
import { lockedPage } from "@/lib/course-kit/access";
import type { Locale } from "@/lib/i18n/config";

/** One lesson: objectives, the three-level explanation, labs and runnable code inside it, common mistakes, a task and a knowledge check. */
export async function KitLesson({ course, found: f, lang }: { course: KitContent; found: Found; lang: Locale }) {
  const { chapter: c, lesson: l, prev, next } = f;
  const t = getDict(lang);
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  const key = lessonKeyIn(course.kit, c, l);
  // The page carries only the start of a lesson that isn't a demo; enrolled (or Pro) learners get the rest from the server (ProGate).
  // Facts that can't be read fail the page, so the last good copy stays and nothing Pro is opened by accident.
  const { locked, course: row } = await lockedPage(course, { lesson: key });
  const text = await course.lesson(key);
  const lessonRowId = row.lessons.get(key)?.id ?? null;
  const jsonLd = { "@context": "https://schema.org", "@type": "LearningResource", name: l.title, ...(l.en !== l.title && { alternateName: l.en }), inLanguage: "bn", educationalLevel: "HSC", learningResourceType: "Lesson", timeRequired: `PT${l.minutes}M`, teaches: text.objectives, isAccessibleForFree: !locked, isPartOf: { "@type": "Course", name: L.name } };
  const step = {
    prev: prev ? `${base}/${c.slug}/${prev.slug}` : `${base}/${c.slug}`,
    next: next ? `${base}/${c.slug}/${next.slug}` : `${base}/${c.slug}/${CHECK_SLUG}`,
    labels: { prev: prev ? L.prev : L.backToChapter, next: next ? L.next : L.assess, prevShort: prev ? L.prevShort : L.chapterShort, nextShort: next ? L.nextShort : L.assessShort, tutor: L.tutor, contents: L.shell.contents, more: L.shell.more, qa: L.shell.qa, search: L.tools.search },
  };
  return (
    <CourseColumns step={step} course={course} locale={lang} outline>
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 sm:pb-16 sm:pt-6 lg:px-6">
      <JsonLd data={[jsonLd, placeLd(course, lang, c, l)]} />
      <article className="ict-lesson mt-3 flex flex-col gap-6">
        <header>
          {l.extra && <p className="mb-2"><span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold">{L.extra}</span></p>}
          <h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{l.title}</h1>
          {/* A title that is English terms already ("Noun ও Pronoun") needs no second line. */}
          {(l.title.match(/[\u0980-\u09ff]/g)?.length ?? 0) > (l.title.match(/[a-z]/gi)?.length ?? 0) && <p className="mt-1 text-[15px] text-muted-foreground">{l.en}</p>}
          <div className="relative mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" /> {L.minutesN.replace("{n}", formatNumber(l.minutes, lang))}
            </span>
            <span>{L.level[l.level]}</span>
            <span className="ml-auto flex items-center gap-1">
              <ReadingSize labels={t.ui.readSize} />
              <BookmarkButton lesson={key} T={L.tools} locale={lang} />
            </span>
          </div>
        </header>
        <RevisionBar T={L.tools} />

        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Target className="size-4" /> {L.lessonObjectives}
          </h2>
          <ul className="mt-2 flex flex-col gap-1 text-[15px]">
            {text.objectives.map((o) => (
              <li key={o} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground" /> {o}
              </li>
            ))}
          </ul>
          {l.prereq && l.prereq.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
              <BookMarked className="size-4 text-muted-foreground" /> {L.prereq}:
              {l.prereq.map((p) => {
                const r = byKeyIn(course, p);
                return r ? (
                  <Link key={p} href={`${base}/${r.chapter.slug}/${r.lesson.slug}`} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold hover:bg-muted/70">
                    {r.lesson.title}
                  </Link>
                ) : null;
              })}
            </p>
          )}
        </section>

        {locked ? <ProGate part={`lesson:${key}`} why={locked} locale={lang} teaser={<Blocks blocks={text.blocks.slice(0, 1)} locale={lang} L={L} lesson={key} />} /> : (
          <>
            <LessonBody course={course} chapterSlug={c.slug} lessonSlug={l.slug} locale={lang} />
            <DemoEnd locale={lang} />
          </>
        )}

        {lessonRowId && (
          <LessonTalk
            title={l.title}
            preview={row.lessons.get(key)?.preview ?? false}
            module={c.title}
            lessonKey={rowKeyIn(course.kit, c, l)}
            lessonId={lessonRowId}
            courseId={row.id}
            self={`${base}/${c.slug}/${l.slug}`}
            locale={lang}
            labels={{ qa: L.shell.qa, notes: L.shell.notes, enrollForNotes: L.shell.enrollForNotes, enroll: L.shell.enroll, enrolling: L.shell.enrolling }}
            community={t.community}
            notes={t.notes}
          />
        )}

        {lessonRowId && <LikeLessons id={lessonRowId} lang={lang} not={[step.prev, step.next]} />}

        <CourseAd slot="lesson-end" />

        <LessonBar lesson={key} {...step} />
      </article>
    </div>
    </CourseColumns>
  );
}
