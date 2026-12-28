import type { Metadata } from "next";
import { UserAvatar } from "@/components/ui/user-avatar";
import { publicUrl } from "@/lib/storage/url";
import { Award, Bell, Bookmark, ChevronRight, GraduationCap, ClipboardCheck, Flame, Hourglass, Medal, MessageSquare, Percent, PlayCircle, Quote, Shuffle, SlidersHorizontal, Sparkles, Target, Timer, UserRound, Settings } from "@/components/icons";
import { eq } from "drizzle-orm";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode } from "react";

import { ArticleRow } from "@/components/content/article-card";
import { ActivityCalendar } from "@/components/dashboard/activity-calendar";
import { railItem } from "@/components/ui/rail-item";
import { CourseCover } from "@/components/course/course-cover";
import { AdSlot } from "@/components/ads/ad-slot";

import { requireUser } from "@/lib/auth/session";
import { countMyComments, myRecentComments } from "@/lib/community/comments";
import { listNotifications } from "@/lib/community/notify";
import { getReadingTopics, listArticles, savedArticles } from "@/lib/content/queries";
import { savedQuotes } from "@/lib/quotes/queries";
import { quoteHref } from "@/components/quotes/quote-item";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { myCourses, myWishlist } from "@/lib/courses";
import { humanDuration } from "@/lib/exam/format";
import { myPractice } from "@/lib/exam/stats";
import { listMyAttempts } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { arrange, DEFAULT_DASH, type DashBlock } from "@/lib/prefs/defs";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

function Stat({ icon, label, value, tint }: { icon: ReactNode; label: string; value: string; tint: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tint}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none">{value}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground sm:text-sm">{label}</span>
      </span>
    </div>
  );
}

const pct = (score: number, max: number) => (max > 0 ? Math.round((score / max) * 100) : 0);

export default async function Dashboard({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const user = await requireUser(locale, `/${locale}/dashboard`);
  const t = getDict(locale);
  const [attempts, saved, practice, courses, wishlist, [profile], sections, notes, myComments, commentCount] = await Promise.all([
    listMyAttempts(user.id),
    savedArticles(user.id),
    myPractice(user.id).catch(() => null),
    myCourses(user.id).catch(() => []),
    myWishlist(user.id).catch(() => []),
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    getReadingTopics(),
    listNotifications(user.id, 6).catch(() => []),
    myRecentComments(user.id, locale, 5).catch(() => []),
    countMyComments(user.id).catch(() => 0),
  ]);
  const savedQ = await savedQuotes(user.id, 6, 0, locale).catch(() => []);
  const now = requestTime();
  const D = t.dashboard;
  const certs = courses.filter((c) => c.serial);

  // Personalisation from onboarding: chosen sections, class, and what's half done.
  const interests = profile?.interests ?? [];
  const chosen = sections.filter((x) => x.kind === "knowledge" && interests.includes(x.slug)).slice(0, 3);
  const forYou = (await Promise.all(chosen.map((x) => listArticles({ locale, sectionId: x.id, categoryId: x.categoryId ?? undefined, limit: 3 }).catch(() => []))))
    .flat()
    .sort((a, b) => +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0))
    .slice(0, 3);
  const checks = [
    ["photo", !!(profile?.avatarKey || user.image)],
    ["bio", !!profile?.bio],
    ["institution", !!profile?.institution],
    // Class only matters for students.
    ["level", !!profile?.levelSlug || (!!profile?.accountType && profile.accountType !== "student")],
    ["district", !!profile?.district],
    ["interests", interests.length > 0],
  ] as const;
  const filled = checks.filter(([, ok]) => ok).length;
  const completeness = Math.round((filled / checks.length) * 100);
  const openExam = attempts.find((a) => a.attempt.status === "in_progress" && a.attempt.expiresAt.getTime() > now);
  const openCourse = courses.find((c) => !c.completedAt && c.total > 0);

  const visible = (publishAt: Date | null) => !publishAt || publishAt.getTime() <= now;
  const finished = attempts.filter((a) => a.attempt.status === "graded" && visible(a.resultPublishAt));
  const percents = finished.map((a) => pct(a.attempt.totalScore, a.attempt.maxScore));
  const avg = percents.length ? Math.round(percents.reduce((x, y) => x + y, 0) / percents.length) : null;
  const best = percents.length ? Math.max(...percents) : null;

  const H = D.home;
  const seeAll = (to: string) => (
    <Link href={href(locale, to)} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground">
      {D.pages.seeAll} →
    </Link>
  );

  // The member arranges these (Customise → Dashboard): their order first, hidden ones left out.
  const blocks: Record<DashBlock, ReactNode> = {
    continue: (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <h2 className="text-lg font-semibold">{t.dashboard.continueTitle}</h2>
          {openExam || openCourse ? (
            <div className="mt-4 flex flex-col gap-2.5">
              {openExam && (
                <Link href={href(locale, `/exams/attempt/${openExam.attempt.id}`)} className="group flex items-center gap-3 rounded-2xl bg-danger-soft/60 p-3.5 transition hover:bg-danger-soft">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-danger">
                    <Hourglass className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-danger">{t.dashboard.continueExam}</span>
                    <span className="block truncate font-semibold">{openExam.title}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              )}
              {openCourse && (
                <Link
                  href={href(locale, openCourse.lastLessonId ? `/courses/${openCourse.slug}/learn/${openCourse.lastLessonId}` : `/courses/${openCourse.slug}`)}
                  className="group flex items-center gap-3 rounded-2xl bg-muted/70 p-3.5 transition hover:bg-muted"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-primary">
                    <PlayCircle className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{openCourse.title}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-card">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round((openCourse.done / openCourse.total) * 100)}%` }} />
                      </span>
                      {formatNumber(Math.round((openCourse.done / openCourse.total) * 100), locale)}%
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-3">
              <p className="font-semibold">{H.startTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{H.startText}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={href(locale, "/exams")} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <ClipboardCheck className="size-4" /> {D.actions.exam}
                </Link>
                <Link href={href(locale, "/exams/practice")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold">
                  <Shuffle className="size-4" /> {D.actions.practice}
                </Link>
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-col rounded-3xl bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 36 36" className="size-16 shrink-0 -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
              {completeness > 0 && <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke={completeness === 100 ? "var(--success)" : "var(--primary)"}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={`${(completeness / 100) * 97.4} 97.4`}
              />}
            </svg>
            <div className="min-w-0">
              <p className="font-display text-2xl leading-none">{formatNumber(completeness, locale)}%</p>
              <h2 className="mt-1 text-sm font-semibold text-muted-foreground">{t.dashboard.complete}</h2>
            </div>
          </div>
          {completeness < 100 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {checks
                .filter(([, ok]) => !ok)
                .map(([k]) => (
                  <Link
                    key={k}
                    href={k === "interests" ? `/${locale}/welcome?edit&next=${encodeURIComponent(`/${locale}/dashboard`)}` : href(locale, "/account")}
                    className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                  >
                    + {t.dashboard.fields[k]}
                  </Link>
                ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-success">{t.dashboard.completeDone}</p>
          )}
        </section>
      </div>
    ),
    // The dashboard footer shows the shortcuts on every page; a second copy here only made the page longer.
    shortcuts: null,
    stats: (
      <section>
        <h2 className="mb-3 text-lg font-semibold">{H.glance}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat tint="tint-violet" icon={<ClipboardCheck className="size-5" />} label={t.dashboard.taken} value={formatNumber(attempts.length, locale)} />
          <Stat tint="tint-blue" icon={<Percent className="size-5" />} label={t.dashboard.average} value={avg === null ? "—" : `${formatNumber(avg, locale)}%`} />
          <Stat tint="tint-amber" icon={<Medal className="size-5" />} label={t.dashboard.best} value={best === null ? "—" : `${formatNumber(best, locale)}%`} />
          <Stat tint="tint-rose" icon={<Flame className="size-5" />} label={t.exams.streak} value={formatNumber(practice?.streak ?? 0, locale)} />
        </div>
      </section>
    ),
    progress: (
      <>
        {practice && practice.attempts > 0 && (
          <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-semibold">{t.exams.myProgress}</h2>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-accent-soft p-3">
                  <Flame className="mx-auto size-5 text-accent" />
                  <p className="mt-1 font-display text-2xl">{formatNumber(practice.streak, locale)}</p>
                  <p className="text-xs text-muted-foreground">{t.exams.streak}</p>
                </div>
                <div className="rounded-2xl bg-secondary p-3">
                  <Timer className="mx-auto size-5 text-primary" />
                  <p className="mt-1 font-display text-lg leading-8">{humanDuration(practice.totalTimeMs, locale)}</p>
                  <p className="text-xs text-muted-foreground">{t.exams.studyTime}</p>
                </div>
                <div className="rounded-2xl bg-success-soft p-3">
                  <Target className="mx-auto size-5 text-success" />
                  <p className="mt-1 font-display text-2xl">{formatNumber(practice.answered ? Math.round((practice.correct / practice.answered) * 100) : 0, locale)}%</p>
                  <p className="text-xs text-muted-foreground">{t.exams.accuracy}</p>
                </div>
              </div>
              <ActivityCalendar days={practice.daily} locale={locale} t={t.exams} />
              {practice.recent.length > 1 && (
                <>
                  <p className="mt-5 text-xs font-semibold text-muted-foreground">{t.exams.trend}</p>
                  <svg viewBox={`0 0 ${(practice.recent.length - 1) * 20} 50`} className="mt-2 h-16 w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
                    <polyline
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                      points={practice.recent.map((r, i) => `${i * 20},${50 - r.pct / 2}`).join(" ")}
                    />
                  </svg>
                </>
              )}
            </div>
            <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-semibold">{t.exams.subjectAccuracy}</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {practice.bySubject.slice(0, 6).map((b) => {
                  const p = b.answered ? Math.round((b.correct / b.answered) * 100) : 0;
                  return (
                    <li key={b.subjectEn}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{locale === "bn" ? b.subjectBn : b.subjectEn}</span>
                        <span className="font-semibold tabular-nums">{formatNumber(p, locale)}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full rounded-full", p >= 80 ? "bg-success" : p >= 50 ? "bg-primary" : "bg-warning")} style={{ width: `${p}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={href(locale, "/exams/practice")} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <Shuffle className="size-4" /> {t.exams.buildQuiz}
                </Link>
                <Link href={href(locale, "/dashboard/saved?tab=questions")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold">
                  <Bookmark className="size-4" /> {t.exams.savedQuestions}
                </Link>
              </div>
            </div>
          </section>
        )}
      </>
    ),
    courses: (
      <section id="courses" className="scroll-mt-32">
        <Head title={t.courses.myCourses} count={courses.length} locale={locale} action={seeAll("/dashboard/courses")} />
        {courses.length === 0 ? (
          <Empty icon={<GraduationCap className="size-5" />} text={t.courses.noCourses} link={{ to: href(locale, "/courses"), label: t.courses.browse }} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {courses.slice(0, 4).map((c) => {
              const p = c.total ? Math.round((c.done / c.total) * 100) : 0;
              const go = c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`;
              return (
                <li key={c.id} className="flex gap-3 rounded-3xl bg-card p-3 shadow-soft">
                  <Link href={href(locale, go)} className="w-24 shrink-0 overflow-hidden rounded-2xl sm:w-28">
                    <CourseCover coverKey={c.coverKey} seed={c.slug} category={c.category} className="aspect-[4/3] size-full" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5 pr-1">
                    <Link href={href(locale, go)} className="line-clamp-2 font-semibold leading-snug hover:text-primary">
                      {c.title}
                    </Link>
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          {formatNumber(c.done, locale)}/{formatNumber(c.total, locale)} {t.courses.lessons}
                        </span>
                        <span className="tabular-nums">{formatNumber(p, locale)}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full rounded-full", c.completedAt ? "bg-success" : "bg-primary")} style={{ width: `${p}%` }} />
                      </div>
                    </div>
                    {c.serial ? (
                      <Link href={href(locale, `/certificates/${c.serial}`)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                        <Award className="size-4" /> {t.courses.viewCertificate}
                      </Link>
                    ) : (
                      <Link href={href(locale, go)} className="text-sm font-semibold text-primary">
                        {c.done ? t.courses.continue : t.courses.start} →
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    ),
    attempts: (
      <section>
        <Head title={t.dashboard.attempts} count={attempts.length} locale={locale} action={attempts.length > 5 ? seeAll("/dashboard/results") : null} />
        {attempts.length === 0 ? (
          <Empty icon={<ClipboardCheck className="size-5" />} text={t.dashboard.none} link={{ to: href(locale, "/exams"), label: t.home.startExam }} />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
            {attempts.slice(0, 5).map(({ attempt, title, resultPublishAt, incomplete }) => {
              const show = attempt.status === "graded" && visible(resultPublishAt);
              const p = pct(attempt.totalScore, attempt.maxScore);
              const status =
                attempt.status === "in_progress" ? t.exams.continue : incomplete ? t.exams.incomplete : attempt.status === "grading" || (attempt.status === "graded" && !show) ? t.dashboard.grading : null;
              return (
                <li key={attempt.id}>
                  <Link href={href(locale, `/exams/attempt/${attempt.id}`)} className="group flex items-center gap-4 p-4 transition hover:bg-muted/50">
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-2xl text-sm font-bold tabular-nums",
                        !show ? "bg-muted text-muted-foreground" : p >= 80 ? "bg-success-soft text-success" : p >= 50 ? "bg-secondary text-primary" : "bg-warning-soft text-warning",
                      )}
                    >
                      {show ? `${formatNumber(p, locale)}%` : <Hourglass className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold group-hover:text-primary">{title}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(attempt.startedAt, locale, true)}
                        {show ? ` · ${formatNumber(attempt.totalScore, locale)}/${formatNumber(attempt.maxScore, locale)}` : status ? ` · ${status}` : ""}
                      </span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    ),
    saved: saved.length === 0 ? null : (
      <>
        <section>
          <Head title={t.dashboard.saved} count={saved.length} locale={locale} action={saved.length > 4 ? seeAll("/dashboard/saved") : null} />
          {saved.length === 0 ? (
            <Empty icon={<Bookmark className="size-5" />} text={t.dashboard.noSaved} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {saved.slice(0, 4).map((a) => (
                <ArticleRow key={a.id} a={a} locale={locale} />
              ))}
            </div>
          )}
        </section>
        {savedQ.length > 0 && (
          <section>
            <Head title={t.quotes.savedTitle} count={savedQ.length} locale={locale} action={
              <Link href={href(locale, "/quotes")} className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground">
                {t.quotes.browse} →
              </Link>
            } />
            <div className="grid gap-3 sm:grid-cols-2">
              {savedQ.slice(0, 4).map((q) => (
                <Link key={q.id} href={quoteHref(q.locale, q)} className="flex gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                  <Quote className="size-5 shrink-0 text-accent/70" aria-hidden />
                  <span className="min-w-0">
                    <span lang={q.locale} className="line-clamp-3 font-medium leading-relaxed">{q.text}</span>
                    <span className="mt-1.5 block truncate text-sm text-muted-foreground">— {q.author}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </>
    ),
    forYou: (
      <>
        {(chosen.length > 0 || profile?.levelSlug) && (
          <section>
            <Head title={t.dashboard.forYou} locale={locale} />
            <div className="mb-3 flex flex-wrap gap-2">
              {profile?.levelSlug && (
                <Link href={`${href(locale, "/exams")}?level=${profile.levelSlug}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <ClipboardCheck className="size-4" /> {t.dashboard.forYouExams}
                </Link>
              )}
              {chosen.map((x) => (
                <Link key={x.slug} href={href(locale, x.path)} className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">
                  {pick(x, "name", locale)}
                </Link>
              ))}
              {interests.includes("courses") && (
                <Link href={href(locale, "/courses")} className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">
                  {t.onboarding.courses}
                </Link>
              )}
            </div>
            {forYou.length > 0 && (
              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                {forYou.map((a) => (
                  <ArticleRow key={a.id} a={a} locale={locale} className={railItem} />
                ))}
              </div>
            )}
          </section>
        )}
      </>
    ),
    // Only the panels that have something in them; none at all, no section.
    side: certs.length + wishlist.length + notes.length + myComments.length === 0 ? null : (
      <section aria-label={H.side} className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {certs.length > 0 && (
        <Panel icon={<Award className="size-4" />} title={D.certificates} count={certs.length} locale={locale} action={certs.length > 0 ? seeAll("/dashboard/certificates") : null}>
          {certs.length === 0 ? (
            <p className="text-sm text-muted-foreground">{D.noCerts}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {certs.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={href(locale, `/certificates/${c.serial}`)} className="hero-pattern group flex items-center gap-3 rounded-2xl p-3 text-white">
                    <Award className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{c.title}</span>
                      <span className="block text-[11px] text-white/65">#{c.serial}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-white/60" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}

        {wishlist.length > 0 && (
          <Panel icon={<GraduationCap className="size-4" />} title={t.courses.wishlist} count={wishlist.length} locale={locale}>
            <ul className="flex flex-col divide-y divide-border">
              {wishlist.slice(0, 4).map((w) => (
                <li key={w.id}>
                  <Link href={href(locale, `/courses/${w.slug}`)} className="block py-2.5 text-sm font-semibold leading-snug hover:text-primary">
                    {w.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {notes.length > 0 && (
        <Panel icon={<Bell className="size-4" />} title={D.notifications} locale={locale} action={seeAll("/dashboard/notifications")}>
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">{D.noNotifications}</p>
          ) : (
            <ul className="divide-y divide-border">
              {notes.slice(0, 5).map((n) => (
                <li key={n.id}>
                  <Link href={n.href ? href(locale, n.href) : "#"} className="flex items-start gap-2.5 py-2.5">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-border" : "bg-accent")} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 block text-sm font-medium">{n.title}</span>
                      <span className="block text-xs text-muted-foreground">{formatDate(n.createdAt, locale, true)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}

        {myComments.length > 0 && (
        <Panel icon={<MessageSquare className="size-4" />} title={D.myComments} count={commentCount} locale={locale} action={seeAll("/dashboard/comments")}>
          {myComments.length === 0 ? (
            <p className="text-sm text-muted-foreground">{D.noComments}</p>
          ) : (
            <ul className="divide-y divide-border">
              {myComments.slice(0, 4).map((c) => (
                <li key={c.id}>
                  <Link href={c.where ? href(locale, c.where.path) : "#"} className="block py-2.5">
                    <span className="line-clamp-2 text-sm">{c.body}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {c.where?.title ?? "—"} · {formatDate(c.createdAt, locale, true)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}
      </section>
    ),
  };
  const order = arrange(DEFAULT_DASH, { order: [], hidden: [] });

  return (
    <>
      {/* Facebook / LinkedIn style top: cover, photo, greeting, then quick chips. */}
      <section data-cover className="mx-auto mb-2 max-w-6xl sm:mb-4 sm:px-4 sm:pt-4">
        <div className="overflow-hidden bg-card shadow-soft sm:rounded-3xl">
          {/* The same cover shape as the profile (3:1), the photo over its edge. */}
          <div className="nd-cover relative aspect-[3/1] max-h-64 w-full lg:aspect-auto lg:h-36">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {publicUrl(profile?.coverKey) && <img src={publicUrl(profile?.coverKey)!} alt="" className="size-full object-cover" />}
          </div>
          <div className="px-4 pb-4 sm:px-6 sm:pb-5">
            <Link href={href(locale, "/dashboard/profile")} className="relative z-10 -mt-11 inline-block rounded-full ring-4 ring-card sm:-mt-14">
              <UserAvatar name={user.name} image={publicUrl(profile?.avatarKey) ?? user.image} className="size-22 rounded-full text-2xl sm:size-28" />
            </Link>
            <h1 className="mt-2 flex flex-wrap items-center gap-x-2 text-xl font-bold leading-tight sm:text-2xl">
              {t.dashboard.hello}, {user.name}
              {(practice?.streak ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  <Flame className="size-3.5" /> {formatNumber(practice?.streak ?? 0, locale)} {H.streakDays}
                </span>
              )}
            </h1>
            <p className="text-sm text-muted-foreground">{t.dashboard.title}</p>
            {/* Actions in one row: my profile, customise, settings. */}
            <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2 lg:max-w-md">
              <Link href={href(locale, "/dashboard/profile")} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
                <UserRound className="size-4" /> <span className="truncate">{t.dashboard.nav.profile}</span>
              </Link>
              <Link href={`${href(locale, "/account")}?tab=customize`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-sm font-semibold hover:bg-foreground/10">
                <SlidersHorizontal className="size-4" /> <span className="truncate">{t.custom.open}</span>
              </Link>
              <Link href={href(locale, "/account")} aria-label={t.account.title} title={t.account.title} className="grid size-10 place-items-center rounded-xl bg-muted hover:bg-foreground/10">
                <Settings className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 sm:gap-8 sm:px-4">
        {!profile?.accountType && (
          <Link
            href={`/${locale}/welcome?edit&next=${encodeURIComponent(`/${locale}/dashboard`)}`}
            className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium">{t.onboarding.banner}</span>
            <span className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.onboarding.bannerCta}</span>
          </Link>
        )}

        {order.map((k) => (
          <Fragment key={k}>{blocks[k]}</Fragment>
        ))}
        <AdSlot slot="dashboard" />
      </div>
    </>
  );
}

/** Section title with an optional count and a "see all" link. */
function Head({ title, count, locale, action }: { title: string; count?: number; locale: Locale; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        {title}
        {!!count && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{formatNumber(count, locale)}</span>}
      </h2>
      {action}
    </div>
  );
}

/** A short one-line empty state instead of a big dashed box. */
function Empty({ icon, text, link }: { icon: ReactNode; text: string; link?: { to: string; label: string } }) {
  return (
    <p className="flex items-center gap-3 rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-soft">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground/70">{icon}</span>
      <span className="min-w-0 flex-1">{text}</span>
      {link && (
        <Link href={link.to} className="shrink-0 font-semibold text-foreground hover:underline">
          {link.label} →
        </Link>
      )}
    </p>
  );
}

/** A small card in the side column. */
function Panel({ icon, title, count, locale, action, children }: { icon: ReactNode; title: string; count?: number; locale: Locale; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft">
      <div className="mb-2 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-muted">{icon}</span>
        <h2 className="flex-1 truncate text-[15px] font-semibold">
          {title}
          {!!count && <span className="ml-1.5 text-xs font-medium text-muted-foreground">{formatNumber(count, locale)}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function requestTime() {
  return Date.now();
}
