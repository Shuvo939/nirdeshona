import { ArrowRight, BookOpen, ChartNoAxesColumn, ChevronRight, CircleCheck, Clock, Flame, House, Layers, MessageCircleQuestion, NotebookPen, RotateCcw, Sparkles, Trophy } from "@/components/icons";

import { PanelButton } from "@/components/course/panels";
import Link from "@/components/ui/link";
import { learnerStats, type Curriculum } from "@/lib/courses";
import { isKitId, readKey } from "@/lib/course-kit/kit";
import { kitSummaryOf } from "@/lib/course-kit/progress";
import { builtinHome, builtinLessonPath } from "@/lib/courses/builtin";
import type { courses, enrollments } from "@/lib/db/schema";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

const QUICK = "flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border px-3 text-sm font-semibold transition hover:bg-muted active:scale-[0.98]";

type Course = typeof courses.$inferSelect;
type Enrollment = typeof enrollments.$inferSelect;

const hm = (min: number, locale: Locale) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const n = (x: number) => formatNumber(x, locale);
  if (locale === "en") return h ? `${n(h)}h ${n(m)}m` : `${n(m)}m`;
  return h ? `${n(h)} ঘ. ${n(m)} মি.` : `${n(m)} মিনিট`;
};

/**
 * The part of a course page that is about the reader: a greeting, where they left off, what comes
 * next, their numbers and (HSC ICT) the lessons worth revising and each chapter's progress. A visitor
 * who is signed in but not enrolled gets a greeting and the free preview lessons.
 */
export async function CoursePersonal({
  locale,
  t,
  name,
  userId,
  course,
  curriculum,
  enrollment,
  startHref,
}: {
  locale: Locale;
  t: Dict;
  name: string;
  userId: string;
  course: Course;
  curriculum: Curriculum;
  enrollment: Enrollment | null;
  startHref: string | null;
}) {
  const M = t.courses.me;
  const first = name.trim().split(/\s+/)[0] || name;
  const lessons = curriculum.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m.title })));
  const link = (l: { id: string; builtinKey: string | null }) => href(locale, builtinLessonPath(course.builtin, l.builtinKey) ?? `/courses/${course.slug}/learn/${l.id}`);
  const n = (x: number) => formatNumber(x, locale);

  if (!enrollment) {
    const preview = lessons.filter((l) => l.preview).slice(0, 4);
    return (
      <section>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <p className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-accent" /> {M.welcomeNew.replace("{name}", first)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{M.notEnrolledText}</p>
          {preview.length > 0 && (
            <>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">{M.preview}</p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {preview.map((l) => (
                  <li key={l.id}>
                    <Link href={link(l)} className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3.5 py-3 text-sm font-semibold transition hover:bg-muted">
                      <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    );
  }

  const [s, ict] = await Promise.all([
    learnerStats(userId, course.id, curriculum),
    course.builtin && isKitId(course.builtin) ? kitSummaryOf(course.builtin, userId).catch(() => null) : null,
  ]);
  const pct = s.total ? Math.round((s.done.size / s.total) * 100) : 0;
  const finished = !!enrollment.completedAt || (s.total > 0 && s.done.size === s.total);
  const last = lessons.find((l) => l.id === enrollment.lastLessonId) ?? null;
  const next = lessons.filter((l) => !s.done.has(l.id) && l.id !== last?.id).slice(0, 3);
  const quiz = lessons.filter((l) => l.kind === "quiz" && l.examId);
  const passed = quiz.filter((l) => (s.scores.get(l.examId!) ?? -1) >= course.passPercent).length;
  const title = finished ? M.welcomeDone : s.done.size === 0 && !last ? M.welcomeNew : M.welcomeBack;
  const text = finished ? M.doneText : s.done.size === 0 && !last ? M.startText : M.goingText;
  const resumeHref = last ? link(last) : (startHref ?? (lessons[0] ? link(lessons[0]) : null));
  const ictLink = (key: string) => href(locale, builtinLessonPath(course.builtin, key) ?? builtinHome(course.builtin) ?? "/");

  const stats = [
    { icon: CircleCheck, value: `${n(s.done.size)}/${n(s.total)}`, label: M.lessonsDone },
    { icon: Clock, value: hm(Math.max(0, s.minutesTotal - s.minutesDone), locale), label: M.timeLeft },
    ict ? { icon: Flame, value: n(ict.streak), label: M.streak } : { icon: Trophy, value: `${n(passed)}/${n(quiz.length)}`, label: M.quizzesPassed },
    { icon: NotebookPen, value: n(s.notes), label: M.notes },
  ];
  // A built-in course: the chapter of the last lesson (the first before any), and the course's own home.
  const at = readKey(last?.builtinKey)?.n ?? ict?.chapters.find((ch) => ch.lessons)?.n;
  const chapterNow = ict ? ict.chapters.find((ch) => ch.n === at) : null;
  const startHome = builtinHome(course.builtin);
  const r = 26;
  const c = 2 * Math.PI * r;

  return (
    <section>
      <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
        {/* Greeting with the course ring. */}
        <div className="flex items-center gap-4">
          <span className="relative grid size-16 shrink-0 place-items-center" role="img" aria-label={`${n(pct)}%`}>
            <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" aria-hidden>
              <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-muted" />
              <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="stroke-success" />
            </svg>
            <span className="text-sm font-bold tabular-nums">{n(pct)}%</span>
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-snug">{title.replace("{name}", first)}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
          </div>
        </div>

        {/* Where they left off. */}
        {resumeHref && !finished && (
          <Link href={resumeHref} className="group flex items-center gap-3 rounded-2xl bg-foreground p-4 text-background transition active:scale-[0.99]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-background/10">
              <BookOpen className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide opacity-70">{last ? M.resume : t.courses.start}</span>
              <span className="block truncate font-bold">{last?.title ?? lessons[0]?.title}</span>
              {last && <span className="block truncate text-xs opacity-70">{last.module}</span>}
            </span>
            <ArrowRight className="size-5 shrink-0 transition group-hover:translate-x-0.5" />
          </Link>
        )}

        {/* One tap to the rest of the course: the chapter being read, its home, questions, notes. */}
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {chapterNow && (
            <li className="sm:col-span-2">
              <Link href={href(locale, `${startHome}/${chapterNow.slug}`)} className={QUICK}>
                <Layers className="size-5 shrink-0" /> <span className="truncate">{M.chapterN.replace("{n}", n(chapterNow.n))}</span>
              </Link>
            </li>
          )}
          {startHome && (
            <li className="sm:col-span-2">
              <Link href={href(locale, startHome)} className={QUICK}>
                <House className="size-5 shrink-0" /> <span className="truncate">{M.home}</span>
              </Link>
            </li>
          )}
          <li>
            <PanelButton kind="qa" label={M.qa} className={QUICK}>
              <MessageCircleQuestion className="size-5 shrink-0" /> <span className="truncate">{M.qa}</span>
            </PanelButton>
          </li>
          <li>
            <PanelButton kind="notes" label={M.notes} className={QUICK}>
              <NotebookPen className="size-5 shrink-0" /> <span className="truncate">{M.notes}</span>
            </PanelButton>
          </li>
          <li className="col-span-2">
            <Link href={href(locale, `/courses/${course.slug}/progress`)} className={QUICK}>
              <ChartNoAxesColumn className="size-5 shrink-0" /> <span className="truncate">{t.courses.myProgress}</span>
            </Link>
          </li>
        </ul>

        {/* Numbers. */}
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((x) => (
            <li key={x.label} className="rounded-2xl bg-muted/60 p-3">
              <x.icon className="size-4 text-muted-foreground" />
              <p className="mt-1.5 text-base font-bold tabular-nums">{x.value}</p>
              <p className="text-xs text-muted-foreground">{x.label}</p>
            </li>
          ))}
        </ul>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* What comes next. */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{M.upNext}</p>
            {next.length ? (
              <ol className="flex flex-col gap-1.5">
                {next.map((l, k) => (
                  <li key={l.id}>
                    <Link href={link(l)} className="flex items-center gap-3 rounded-2xl px-2 py-2 text-sm transition hover:bg-muted">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold tabular-nums">{n(k + 1)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{l.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{l.module}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-2xl bg-success-soft px-3.5 py-3 text-sm font-semibold text-success">{M.allDone}</p>
            )}
          </div>

          {/* HSC ICT: what to revise. */}
          {ict && ict.weak.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <RotateCcw className="size-3.5" /> {M.revise} <span className="font-medium normal-case">· {M.reviseText}</span>
              </p>
              <ul className="flex flex-col gap-1.5">
                {ict.weak.slice(0, 4).map((w) => (
                  <li key={w.key}>
                    <Link href={ictLink(w.key)} className="flex items-center gap-3 rounded-2xl px-2 py-2 text-sm transition hover:bg-muted">
                      <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold tabular-nums text-warning">
                        {n(w.score)}/{n(w.total)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{w.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* A built-in course: every chapter. */}
        {ict && (
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{M.chapters}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {ict.chapters.filter((ch) => ch.lessons).map((ch) => {
                const p = ch.lessons ? Math.round((ch.done / ch.lessons) * 100) : 0;
                return (
                  <li key={ch.n}>
                   <Link href={href(locale, `${startHome}/${ch.slug}`)} className="block h-full rounded-2xl bg-muted/60 p-3 transition hover:bg-muted active:scale-[0.99]">
                    <p className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 flex-1 truncate font-semibold">
                        {n(ch.n)}. {ch.title}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {n(ch.done)}/{n(ch.lessons)}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </p>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-background">
                      <span className={cn("block h-full rounded-full", p === 100 ? "bg-success" : "bg-foreground")} style={{ width: `${p}%` }} />
                    </span>
                    {ch.accuracy !== null && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {n(ch.accuracy)}% {M.accuracy}
                      </p>
                    )}
                   </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
