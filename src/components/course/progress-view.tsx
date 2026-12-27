import { Award, BookOpen, CheckCircle2, Circle, ClipboardCheck, Clock, NotebookPen, Repeat } from "@/components/icons";
import Link from "@/components/ui/link";

import { KIND_ICON, minutesLabel } from "@/components/course/course-card";
import { PageHero } from "@/components/ui/page-hero";
import { PrintButton } from "@/components/ui/print-button";
import { builtinLessonPath } from "@/lib/courses/builtin";
import { getCurriculum, learnerStats, myCourses } from "@/lib/courses";
import type { courses, enrollments } from "@/lib/db/schema";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";

type Course = typeof courses.$inferSelect;
type Enrollment = typeof enrollments.$inferSelect;
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

/**
 * A learner's own numbers in one course, printable as a course summary (PDF via the print dialog).
 * Shown inside the course's own player: /courses/<slug>/progress, or /ict/progress for HSC ICT.
 */
export async function ProgressView({ locale, userId, course, enrollment, crumbs }: { locale: Locale; userId: string; course: Course; enrollment: Enrollment; crumbs?: { label: string; href?: string }[] }) {
  const t = getDict(locale);
  const curriculum = await getCurriculum(course.id);
  const [s, mine] = await Promise.all([learnerStats(userId, course.id, curriculum), myCourses(userId)]);
  const serial = mine.find((c) => c.id === course.id)?.serial ?? null;
  const pct = s.total ? Math.round((s.done.size / s.total) * 100) : 0;
  const quizLessons = curriculum.flatMap((m) => m.lessons).filter((l) => l.kind === "quiz" && l.examId);
  const quizzesPassed = quizLessons.filter((l) => (s.scores.get(l.examId!) ?? -1) >= course.passPercent).length;
  const learn = (id: string) => {
    const l = curriculum.flatMap((m) => m.lessons).find((x) => x.id === id);
    return href(locale, builtinLessonPath(course.builtin, l?.builtinKey) ?? `/courses/${course.slug}/learn/${id}`);
  };
  const n = (x: number) => formatNumber(x, locale);

  const cards = [
    { icon: BookOpen, label: t.courses.statLessons, value: `${n(s.done.size)}/${n(s.total)}` },
    { icon: Clock, label: t.courses.statTime, value: `${minutesLabel(s.minutesDone, locale)}`, sub: `/ ${minutesLabel(s.minutesTotal, locale)}` },
    // Quiz numbers only where the course has quiz lessons.
    ...(quizLessons.length
      ? [
          { icon: ClipboardCheck, label: t.courses.statQuizzes, value: `${n(quizzesPassed)}/${n(quizLessons.length)}` },
          { icon: Repeat, label: t.courses.statAttempts, value: n(s.quizAttempts) },
        ]
      : []),
    { icon: NotebookPen, label: t.courses.statNotes, value: n(s.notes) },
  ];

  return (
    <>
      <PageHero
        title={t.courses.statsTitle}
        text={course.title}
        crumbs={
          crumbs ?? [
            { label: t.nav.home, href: href(locale, "/") },
            { label: t.courses.title, href: href(locale, "/courses") },
            { label: course.title, href: href(locale, `/courses/${course.slug}`) },
            { label: t.courses.myProgress },
          ]
        }
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4">
        <section className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:p-6">
          <div className="relative size-28 shrink-0 self-center">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12" className="stroke-muted" />
              <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-primary" strokeDasharray={`${(pct / 100) * 314} 314`} />
            </svg>
            <span className="absolute inset-0 grid place-items-center font-display text-3xl text-brand-deep">{n(pct)}%</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-muted-foreground">
            <p>
              {t.courses.statEnrolled}: <b className="text-foreground">{formatDate(enrollment.enrolledAt, locale)}</b>
            </p>
            {enrollment.lastSeenAt && (
              <p>
                {t.courses.statLastSeen}: <b className="text-foreground">{formatDate(enrollment.lastSeenAt, locale)}</b>
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {serial ? (
                <Link href={href(locale, `/certificates/${serial}`)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent print:hidden">
                  <Award className="size-4" /> {t.courses.viewCertificate}
                </Link>
              ) : (
                enrollment.lastLessonId && (
                  <Link href={learn(enrollment.lastLessonId)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground print:hidden">
                    {t.courses.continue}
                  </Link>
                )
              )}
              <PrintButton label={t.courses.summaryPdf} />
            </div>
          </div>
        </section>

        <section className={cn("grid grid-cols-2 gap-3", cards.length === 5 ? "sm:grid-cols-5" : "sm:grid-cols-3")}>
          {cards.map((c, i) => (
            <div key={c.label} className={cn("rounded-3xl border border-border bg-card p-4 shadow-soft", i === cards.length - 1 && cards.length % 2 === 1 && "col-span-2 sm:col-span-1")}>
              <c.icon className="size-5 text-primary" />
              <p className="mt-2 text-xl font-bold tabular-nums text-brand-deep">{c.value}</p>
              {c.sub && <p className="text-xs text-muted-foreground">{c.sub}</p>}
              <p className="mt-0.5 text-xs text-muted-foreground">{c.label}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-4">
          {curriculum.map((m, mi) => {
            const mDone = m.lessons.filter((l) => s.done.has(l.id)).length;
            return (
              <div key={m.id} className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft print:break-inside-avoid">
                <p className="flex items-center justify-between gap-3 border-b border-border bg-muted/50 px-5 py-3 text-sm font-semibold">
                  <span>
                    {n(mi + 1)}. {m.title}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {n(mDone)}/{n(m.lessons.length)}
                  </span>
                </p>
                <ul className="divide-y divide-border">
                  {m.lessons.map((l) => {
                    const I = KIND_ICON[l.kind];
                    const best = l.examId ? s.scores.get(l.examId) : undefined;
                    const ok = s.done.has(l.id);
                    return (
                      <li key={l.id}>
                        <Link href={learn(l.id)} className="flex min-h-12 items-center gap-3 px-5 py-2.5 text-sm hover:bg-muted/50">
                          {ok ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <Circle className="size-5 shrink-0 text-border" />}
                          <span className={cn("min-w-0 flex-1", ok && "text-muted-foreground")}>{l.title}</span>
                          <I className="size-4 shrink-0 text-muted-foreground" />
                          {l.kind === "quiz" && (
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                                best === undefined ? "bg-muted text-muted-foreground" : best >= course.passPercent ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
                              )}
                              title={t.courses.bestScore}
                            >
                              {best === undefined ? t.courses.notStarted : `${n(Math.round(best))}%`}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
