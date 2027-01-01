import { AdSlot } from "@/components/ads/ad-slot";
import type { Metadata } from "next";
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardCheck, Clock, ExternalLink, FileDown, Lock, Megaphone, MessageCircleQuestion, NotebookPen, Paperclip } from "@/components/icons";
import Link from "@/components/ui/link";
import { SideRight, SideShell } from "@/components/ui/side-shell";
import { CurriculumList } from "@/components/course/curriculum-list";
import { PageOutline } from "@/components/course/page-outline";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";

import { CommentThread } from "@/components/community/comment-thread";
import { RichMarkdown } from "@/components/content/rich-markdown";
import { KIND_ICON } from "@/components/course/course-card";
import { EnrollButton } from "@/components/course/course-client";
import { CurriculumDrawer, MarkComplete } from "@/components/course/lesson-client";
import { LessonNotes } from "@/components/course/notes";
import { ReadingSize } from "@/components/content/reading-size";
import { SaveOffline } from "@/components/offline/save-offline";
import { CurriculumSearch, LessonVideo } from "@/components/course/player-client";
import { MarkCostNote } from "@/components/exam/mark-cost";
import { StartExamButton } from "@/components/exam/start-button";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getExamById } from "@/lib/content/queries";
import { quizState, completedLessonIds, getCourse, getCurriculum, getEnrollment, lessonNotesFor, touchLesson } from "@/lib/courses";
import { lockedLessons, nextToDo } from "@/lib/courses/gating";
import { courseTier, lessonOpen } from "@/lib/courses/access";
import { HereLesson, LessonPanelButtons, PanelButton, PanelTiles } from "@/components/course/panels";
import { PlayerPanels } from "@/components/course/player-panels";
import { builtinLessonPath } from "@/lib/courses/builtin";
import { newestNews } from "@/lib/courses/news";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { setting } from "@/lib/settings";
import { CourseView } from "@/components/course-kit/course-view";
import { GO_BACK, HEADER_BACK } from "@/components/layout/header-btn";
import { AppMark } from "@/components/layout/brand";
import { accountLabels } from "@/components/layout/account-labels";
import { HeaderAccount } from "@/components/layout/header-account";
import { videoEmbed } from "@/lib/courses/video";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function LessonPage({ params }: PageProps<"/[lang]/courses/[slug]/learn/[lessonId]">) {
  const { lang, slug, lessonId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(lessonId)) notFound();
  const locale: Locale = lang;
  const row = await getCourse(decodeURIComponent(slug)).catch(() => null);
  if (!row) notFound();
  const { course } = row;
  const user = await getSessionUser();
  const staff = !!user && roleAtLeast(user.role, "teacher");
  if (course.status !== "published" && !staff) notFound();

  const curriculum = await getCurriculum(course.id);
  const lessons = curriculum.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })));
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx < 0) notFound();
  const lesson = lessons[idx];
  // A built-in course (HSC ICT) has its own lesson pages.
  const own = builtinLessonPath(course.builtin, lesson.builtinKey);
  if (own) redirect(href(locale, own));
  const [enrollment, tier] = await Promise.all([user ? getEnrollment(user.id, course.id) : null, staff ? ("pro" as const) : courseTier(user?.id, course.id)]);
  const proLocked = !staff && !lessonOpen(course.access, lesson, tier);
  const canView = (!!enrollment || lesson.preview || staff) && !proLocked;
  const self = href(locale, `/courses/${course.slug}/learn/${lesson.id}`);
  if (!user && !lesson.preview) redirect(href(locale, `/login?next=${encodeURIComponent(self)}`));

  const t = getDict(locale);
  const [done, popup, newsAt, exam, quiz] = await Promise.all([
    user && enrollment ? completedLessonIds(user.id, course.id) : Promise.resolve(new Set<string>()),
    setting("courses.popup").then((v) => v > 0),
    newestNews(course.id).catch(() => null),
    lesson.kind === "quiz" && lesson.examId ? getExamById(lesson.examId) : Promise.resolve(null),
    user && lesson.kind === "quiz" && lesson.examId ? quizState(user.id, lesson.examId) : Promise.resolve(null),
  ]);
  const note = !popup && user && enrollment ? await lessonNotesFor(user.id, lesson.id) : [];
  // Sequential courses: lessons after the first unfinished one stay locked (staff see everything).
  const locked = course.sequential && enrollment && !staff ? lockedLessons(lessons, done) : new Set<string>();
  const isLocked = locked.has(lesson.id);
  const toDo = isLocked ? nextToDo(lessons, done) : null;
  if (user && enrollment && !isLocked) after(() => touchLesson(user.id, course.id, lesson.id).catch(() => {}));

  const learn = (id: string) => href(locale, `/courses/${course.slug}/learn/${id}`);
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;
  const video = lesson.kind === "video" ? videoEmbed(lesson.videoUrl?.startsWith("http") || lesson.videoUrl?.startsWith("/") ? lesson.videoUrl : publicUrl(lesson.videoUrl)) : null;
  const pdf = lesson.kind === "pdf" ? publicUrl(lesson.fileKey) : null;
  const I = KIND_ICON[lesson.kind];
  const sidebar = (
    <CurriculumSearch placeholder={t.courses.searchLessons} empty={t.courses.noLessonMatch}>
      <CurriculumList curriculum={curriculum} current={lesson.id} done={done} locked={locked} learn={learn} locale={locale} />
    </CurriculumSearch>
  );
  const quizBase = `${self}/quiz`;
  const P = COURSE_PANELS[locale];

  const right = (
    <div className="course-ui flex flex-col gap-5">
      {enrollment && (
        <section className="rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-bold">{t.courses.progress}</h2>
            <span className="text-sm font-bold tabular-nums">{formatNumber(pct, locale)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
          </div>
          <Link href={href(locale, `/courses/${course.slug}/progress`)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-2xl bg-muted text-sm font-semibold transition hover:bg-muted/70">
            {t.courses.myProgress}
          </Link>
        </section>
      )}
      <PageOutline selector="#lesson-body" title={P.onPage} />
      <PanelTiles locale={locale} title={P.tools} tutor={t.help.agent.name} courseId={course.id} newsAt={newsAt} news={!popup} />
      <AdSlot slot="lesson-side" wideOnly off={tier === "pro"} />
    </div>
  );

  return (
    <div className="course-ui bg-surface">
      <HereLesson id={lesson.id} title={lesson.title} preview={lesson.preview} module={lesson.moduleTitle} />
      <PlayerPanels course={{ id: course.id, slug: course.slug, enrolled: !!enrollment, staff }} builtin={course.builtin} locale={locale} community={t.community} notes={t.notes} hashScope={popup} />
      {/* Course bar */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur" data-site-header>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 lg:h-(--header-h)">
          <Link href={href(locale, `/courses/${course.slug}`)} className="grid size-9 shrink-0 place-items-center rounded-xl hover:bg-muted lg:hidden" aria-label={course.title}>
            <ArrowLeft className="size-4" />
          </Link>
          <Link href={href(locale, "/")} aria-label={t.brand} className="shrink-0 max-sm:hidden">
            <AppMark className="size-9" alt={t.brand} />
          </Link>
          <Link href={href(locale, `/courses/${course.slug}`)} title={course.title} className={HEADER_BACK}>
            <ArrowLeft className="size-5" /> {GO_BACK[locale]}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base text-brand-deep">{course.title}</p>
            {enrollment && (
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                <Link href={href(locale, `/courses/${course.slug}/progress`)} title={t.courses.myProgress} className="text-xs font-semibold tabular-nums text-primary hover:underline">
                  {formatNumber(pct, locale)}%
                </Link>
              </div>
            )}
          </div>
          <CurriculumDrawer label={t.courses.contents} close={t.ui.close}>
            {sidebar}
          </CurriculumDrawer>
          <span data-course-dup className="contents">
          {popup && (
            <>
              <PanelButton kind="qa" label={P.qa} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted max-sm:hidden">
                <MessageCircleQuestion className="size-5" />
              </PanelButton>
              <PanelButton kind="notes" label={P.notes} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted max-sm:hidden">
                <NotebookPen className="size-5" />
              </PanelButton>
            </>
          )}
          <PanelButton kind="news" label={P.news} courseId={course.id} newsAt={newsAt} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted">
            <Megaphone className="size-5" />
          </PanelButton>
          </span>
          <CourseView locale={locale} />
          <HeaderAccount locale={locale} labels={accountLabels(locale)} />
        </div>
      </div>

      <SideShell sidebar={<div className="-mx-3 -my-4">{sidebar}</div>} label={t.courses.contents}>
        <SideRight solid right={right} label={P.tools}>
        <main id="main" className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-5 px-4 py-6 lg:px-6">
          <header>
            <h1 className="text-[1.75rem] leading-snug text-brand-deep sm:text-3xl">{lesson.title}</h1>
            <p className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <I className="size-4 text-primary" /> {t.courses.kinds[lesson.kind]}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" /> {formatNumber(lesson.minutes, locale)} {t.courses.minutes}
              </span>
              <span>{t.courses.lessonOf} {formatNumber(idx + 1, locale)}/{formatNumber(lessons.length, locale)}</span>
            </p>
          </header>

          {proLocked ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl bg-foreground p-8 text-center text-background shadow-soft">
              <span className="grid size-14 place-items-center rounded-2xl bg-background/15">
                <Lock className="size-6" />
              </span>
              <p className="text-lg font-semibold">{t.courses.proLocked}</p>
              <p className="max-w-sm opacity-80">{t.courses.proLockedText}</p>
              <Link href={href(locale, `/pricing?course=${encodeURIComponent(course.slug)}`)} className="inline-flex min-h-11 items-center rounded-full bg-background px-6 text-sm font-semibold text-foreground">
                {t.courses.getPro}
              </Link>
            </div>
          ) : !canView ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
              <span className="grid size-14 place-items-center rounded-2xl tint-green">
                <Lock className="size-6" />
              </span>
              <p className="max-w-sm text-muted-foreground">{t.courses.enrollToView}</p>
              <div className="w-full max-w-xs">
                <EnrollButton courseId={course.id} label={t.courses.enroll} busyLabel={t.courses.enrolling} firstLessonHref={self} loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)} />
              </div>
            </div>
          ) : isLocked ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
              <span className="grid size-14 place-items-center rounded-2xl tint-amber">
                <Lock className="size-6" />
              </span>
              <p className="text-lg font-semibold">{t.courses.lockedTitle}</p>
              <p className="max-w-sm text-muted-foreground">{t.courses.lockedText}</p>
              {toDo && (
                <Link href={learn(toDo)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">
                  {t.courses.goToNext} <ChevronRight className="size-4" />
                </Link>
              )}
            </div>
          ) : (
            <>
              {video && (
                <LessonVideo
                  kind={video.kind}
                  src={video.src}
                  title={lesson.title}
                  lessonId={lesson.id}
                  labels={{ pin: t.courses.pinVideo, unpin: t.courses.unpinVideo, resumed: t.courses.resumed, speed: t.courses.speed }}
                />
              )}

              {pdf && (
                <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                    <p className="flex items-center gap-2 font-semibold">
                      <FileDown className="size-5 text-primary" /> PDF
                    </p>
                    <a href={pdf} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      <ExternalLink className="size-4" /> {t.courses.openPdf}
                    </a>
                  </div>
                  <iframe src={pdf} title={lesson.title} className="hidden h-[70vh] w-full md:block" />
                </div>
              )}

              {lesson.kind === "quiz" && (
                <div className="hero-pattern flex flex-col gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
                    <ClipboardCheck className="size-7" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xl">{exam?.title ?? lesson.title}</p>
                    <p className="mt-1 text-sm text-white/80">{t.courses.quizPass.replace("{pct}", formatNumber(course.passPercent, locale))}</p>
                    <p className="mt-1 text-xs text-white/70">{t.courses.quizInCourse}</p>
                    {exam && user && !quiz?.runningId && <MarkCostNote examId={exam.id} userId={user.id} locale={locale} className="mt-2 text-white/85" />}
                    {quiz?.latest && (
                      <p className="mt-2 text-sm">
                        {t.courses.lastScore}:{" "}
                        <b className={quiz.latest.pct >= course.passPercent ? "text-accent" : "text-white"}>{formatNumber(quiz.latest.pct, locale)}%</b>
                        {" · "}
                        <Link href={`${quizBase}/${quiz.latest.id}`} className="font-semibold underline underline-offset-2">
                          {t.courses.seeResult}
                        </Link>
                      </p>
                    )}
                  </div>
                  {exam && enrollment && (
                    quiz?.runningId ? (
                      <Link href={`${quizBase}/${quiz.runningId}`} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent">
                        {t.courses.continueQuiz}
                      </Link>
                    ) : (
                      <StartExamButton
                        examId={exam.id}
                        locale={locale}
                        label={quiz?.latest ? t.courses.retakeQuiz : t.courses.takeQuiz}
                        errorLabel={t.auth.error}
                        attemptBase={quizBase}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 font-semibold text-on-accent disabled:opacity-60"
                      />
                    )
                  )}
                </div>
              )}

              {lesson.body && (
                <article className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
                  <div className="mb-3 flex justify-end">
                    <SaveOffline title={lesson.title} labels={t.ui.offline} />
                    <ReadingSize labels={t.ui.readSize} />
                  </div>
                  <div id="lesson-body">
                    <RichMarkdown className="prose-nd" locale={locale}>{lesson.body}</RichMarkdown>
                  </div>
                </article>
              )}

              {lesson.resources.length > 0 && (
                <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
                  <h2 className="mb-3 flex items-center gap-2 text-lg text-brand-deep">
                    <Paperclip className="size-5 text-primary" /> {t.courses.resources}
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {lesson.resources.map((r, i) => {
                      const url = r.key ? publicUrl(r.key) : r.url;
                      return url ? (
                        <li key={i}>
                          <a href={url} target="_blank" rel="noopener" className="flex min-h-12 items-center gap-3 rounded-2xl border border-border px-4 py-2.5">
                            {r.key ? <FileDown className="size-4 shrink-0 text-primary" /> : <ExternalLink className="size-4 shrink-0 text-primary" />}
                            <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                          </a>
                        </li>
                      ) : null;
                    })}
                  </ul>
                </section>
              )}

              {enrollment && (
                <MarkComplete
                  lessonId={lesson.id}
                  done={done.has(lesson.id)}
                  nextHref={next ? learn(next.id) : null}
                  certBase={href(locale, "/certificates")}
                  labels={{
                    mark: t.courses.markDone,
                    done: t.courses.done,
                    undo: t.courses.undo,
                    notPassed: t.courses.quizNotPassed,
                    exercisesNotPassed: t.courses.exercisesNotPassed,
                    locked: t.courses.lockedError,
                    congrats: t.courses.congrats,
                    viewCertificate: t.courses.viewCertificate,
                  }}
                />
              )}

              {/* A free preview read by someone not enrolled: the way on, right where the lesson ends. */}
              {!enrollment && !staff && (
                <div className="flex flex-col gap-4 rounded-3xl bg-primary p-5 text-primary-foreground shadow-soft sm:flex-row sm:items-center sm:p-6">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold">{t.courses.previewTitle}</p>
                    <p className="mt-1 text-sm opacity-80">{t.courses.previewText}</p>
                  </div>
                  <div className="w-full sm:w-56">
                    <EnrollButton className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 dark:hover:bg-primary-foreground/90" courseId={course.id} label={t.courses.enroll} busyLabel={t.courses.enrolling} firstLessonHref={self} loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)} />
                  </div>
                </div>
              )}

              {lesson.kind !== "quiz" && <AdSlot slot="lesson-end" off={tier === "pro"} />}

              <div className="flex items-center justify-between gap-3">
                {prev ? (
                  <Link href={learn(prev.id)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold">
                    <ChevronLeft className="size-4" /> {t.courses.prev}
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link href={learn(next.id)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold">
                    {t.courses.next} <ChevronRight className="size-4" />
                  </Link>
                )}
              </div>

              {popup ? (
                <LessonPanelButtons locale={locale} />
              ) : (
                <>
                  {enrollment && (
                    <LessonNotes
                      lessonId={lesson.id}
                      initial={note.map((n) => ({ ...n, createdAt: n.createdAt.toISOString(), updatedAt: n.updatedAt.toISOString() }))}
                      labels={t.notes}
                      locale={locale}
                      allHref={href(locale, `/dashboard/notes?course=${course.id}`)}
                    />
                  )}

                  <div id="qa" className="rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-6">
                    <CommentThread
                      target={{ kind: "lesson", id: lesson.id }}
                      locale={locale}
                      loginHref={href(locale, `/login?next=${encodeURIComponent(`${self}#comments`)}`)}
                      signupHref={href(locale, "/signup")}
                      postAuthorId={course.instructorId}
                      labels={t.community}
                      title={t.community.qaTitle}
                      placeholder={t.community.qaPlaceholder}
                      empty={t.community.qaEmpty}
                    />
                  </div>
                </>
              )}
            </>
          )}
        </main>
        </SideRight>
      </SideShell>
    </div>
  );
}
