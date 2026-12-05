import type { Metadata } from "next";
import { Award, Bookmark, ChevronRight, GraduationCap, ClipboardCheck, Flame, Hourglass, Medal, Percent, PlayCircle, Shuffle, Sparkles, Target, Timer, UserRound } from "lucide-react";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ArticleCard } from "@/components/content/article-card";
import { CourseCover } from "@/components/course/course-cover";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { getSections, listArticles, savedArticles } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { myCourses, myWishlist } from "@/lib/courses";
import { humanDuration } from "@/lib/exam/format";
import { myPractice } from "@/lib/exam/stats";
import { listMyAttempts } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 bg-card p-4 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none text-brand-deep">{value}</span>
        <span className="mt-1 block truncate text-sm text-muted-foreground">{label}</span>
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
  const [attempts, saved, practice, courses, wishlist, [profile], sections] = await Promise.all([
    listMyAttempts(user.id),
    savedArticles(user.id),
    myPractice(user.id).catch(() => null),
    myCourses(user.id).catch(() => []),
    myWishlist(user.id).catch(() => []),
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    getSections(),
  ]);
  const now = requestTime();

  // Personalisation from onboarding: chosen sections, class, and what's half done.
  const interests = profile?.interests ?? [];
  const chosen = sections.filter((x) => x.kind === "knowledge" && interests.includes(x.slug)).slice(0, 3);
  const forYou = (await Promise.all(chosen.map((x) => listArticles({ locale, sectionId: x.id, limit: 3 }).catch(() => []))))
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

  return (
    <>
      <PageHero
        title={`${t.dashboard.hello}, ${user.name}`}
        text={t.dashboard.title}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.nav.dashboard }]}
      >
        <Link href={href(locale, "/account")} className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-soft hover:border-primary/40">
          <UserRound className="size-4 text-primary" /> {t.dashboard.editProfile}
        </Link>
      </PageHero>

      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4">
        {!profile?.accountType && (
          <Link
            href={`/${locale}/welcome?edit&next=${encodeURIComponent(`/${locale}/dashboard`)}`}
            className="flex items-center gap-4 rounded-3xl border border-primary/30 bg-secondary p-4 shadow-soft transition hover:border-primary sm:p-5"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium text-brand-deep">{t.onboarding.banner}</span>
            <span className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.onboarding.bannerCta}</span>
          </Link>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-brand-deep">{t.dashboard.complete}</h2>
              <span className="font-display text-2xl text-primary">{formatNumber(completeness, locale)}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${completeness}%` }} />
            </div>
            {completeness < 100 ? (
              <>
                <p className="mt-3 text-sm text-muted-foreground">{t.dashboard.completeHint}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {checks
                    .filter(([, ok]) => !ok)
                    .map(([k]) => (
                      <Link
                        key={k}
                        href={k === "interests" ? `/${locale}/welcome?edit&next=${encodeURIComponent(`/${locale}/dashboard`)}` : href(locale, "/account")}
                        className="rounded-full border border-dashed border-primary/40 px-3 py-1 text-sm font-medium text-primary hover:bg-secondary"
                      >
                        + {t.dashboard.fields[k]}
                      </Link>
                    ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-success">{t.dashboard.completeDone}</p>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-semibold text-brand-deep">{t.dashboard.continueTitle}</h2>
            <div className="mt-3 flex flex-col gap-2">
              {openExam && (
                <Link href={href(locale, `/exams/attempt/${openExam.attempt.id}`)} className="group flex items-center gap-3 rounded-2xl bg-danger-soft/60 p-3 transition hover:bg-danger-soft">
                  <Hourglass className="size-5 shrink-0 text-danger" />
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
                  className="group flex items-center gap-3 rounded-2xl bg-secondary p-3 transition hover:brightness-95"
                >
                  <PlayCircle className="size-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-primary">
                      {t.dashboard.continueCourse} · {formatNumber(Math.round((openCourse.done / openCourse.total) * 100), locale)}%
                    </span>
                    <span className="block truncate font-semibold">{openCourse.title}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              )}
              {!openExam && !openCourse && <p className="text-sm text-muted-foreground">{t.dashboard.nothingToContinue}</p>}
            </div>
          </section>
        </div>

        {(chosen.length > 0 || profile?.levelSlug) && (
          <section>
            <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.dashboard.forYou}</h2>
            <div className="mb-4 flex flex-wrap gap-2">
              {profile?.levelSlug && (
                <Link href={`${href(locale, "/exams")}?level=${profile.levelSlug}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <ClipboardCheck className="size-4" /> {t.dashboard.forYouExams}
                </Link>
              )}
              {chosen.map((x) => (
                <Link key={x.slug} href={href(locale, `/${x.slug}`)} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/40">
                  {pick(x, "name", locale)}
                </Link>
              ))}
              {interests.includes("courses") && (
                <Link href={href(locale, "/courses")} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/40">
                  {t.onboarding.courses}
                </Link>
              )}
            </div>
            {forYou.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {forYou.map((a) => (
                  <ArticleCard key={a.id} a={a} locale={locale} />
                ))}
              </div>
            )}
          </section>
        )}

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border shadow-soft lg:grid-cols-4">
          <Stat icon={<ClipboardCheck className="size-5" />} label={t.dashboard.taken} value={formatNumber(attempts.length, locale)} />
          <Stat icon={<Percent className="size-5" />} label={t.dashboard.average} value={avg === null ? "—" : `${formatNumber(avg, locale)}%`} />
          <Stat icon={<Medal className="size-5" />} label={t.dashboard.best} value={best === null ? "—" : `${formatNumber(best, locale)}%`} />
          <Stat icon={<Bookmark className="size-5" />} label={t.dashboard.savedCount} value={formatNumber(saved.length, locale)} />
        </div>

        {practice && practice.attempts > 0 && (
          <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl text-brand-deep">{t.exams.myProgress}</h2>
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
              <p className="mt-5 text-xs font-semibold text-muted-foreground">{t.exams.last28}</p>
              <div className="mt-2 grid grid-cols-14 gap-1">
                {days28().map((d) => (
                  <span key={d} title={d} className={cn("aspect-square rounded-[5px]", practice.activeDays.includes(d) ? "bg-primary" : "bg-muted")} />
                ))}
              </div>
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
            <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl text-brand-deep">{t.exams.subjectAccuracy}</h2>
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
                <Link href={href(locale, "/exams/saved")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary">
                  <Bookmark className="size-4" /> {t.exams.savedQuestions}
                </Link>
              </div>
            </div>
          </section>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl text-brand-deep">{t.courses.myCourses}</h2>
            <Link href={href(locale, "/courses")} className="text-sm font-semibold text-primary">
              {t.courses.browse} →
            </Link>
          </div>
          {courses.length === 0 ? (
            <p className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
              <GraduationCap className="size-8 text-primary" />
              {t.courses.noCourses}
              <Link href={href(locale, "/courses")} className="font-semibold text-primary">
                {t.courses.browse}
              </Link>
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {courses.map((c) => {
                const p = c.total ? Math.round((c.done / c.total) * 100) : 0;
                const go = c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`;
                return (
                  <li key={c.id} className="flex gap-4 rounded-3xl border border-border bg-card p-3 shadow-soft">
                    <Link href={href(locale, go)} className="w-28 shrink-0 overflow-hidden rounded-2xl sm:w-32">
                      <CourseCover title={c.title} coverKey={c.coverKey} seed={c.slug} className="aspect-[4/3] size-full" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-1 pr-1">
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

        {wishlist.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.courses.wishlist}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {wishlist.map((w) => (
                <li key={w.id}>
                  <Link href={href(locale, `/courses/${w.slug}`)} className="flex min-h-16 flex-col justify-center rounded-3xl border border-border bg-card px-5 py-3 shadow-soft hover:border-primary/40">
                    <span className="font-semibold leading-snug">{w.title}</span>
                    {w.subtitle && <span className="line-clamp-1 text-sm text-muted-foreground">{w.subtitle}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.dashboard.attempts}</h2>
          {attempts.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
              {t.dashboard.none}{" "}
              <Link href={href(locale, "/exams")} className="font-semibold text-primary">
                {t.home.startExam}
              </Link>
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {attempts.map(({ attempt, title, resultPublishAt }) => {
                const show = attempt.status === "graded" && visible(resultPublishAt);
                const p = pct(attempt.totalScore, attempt.maxScore);
                const status =
                  attempt.status === "in_progress" ? t.exams.continue : attempt.status === "grading" || (attempt.status === "graded" && !show) ? t.dashboard.grading : null;
                return (
                  <li key={attempt.id}>
                    <Link
                      href={href(locale, `/exams/attempt/${attempt.id}`)}
                      className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft transition hover:border-primary/40 sm:p-5"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold group-hover:text-primary">{title}</span>
                        <span className="text-sm text-muted-foreground">{formatDate(attempt.startedAt, locale, true)}</span>
                        {show && (
                          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                            <span className={cn("block h-full rounded-full", p >= 80 ? "bg-success" : p >= 50 ? "bg-primary" : "bg-warning")} style={{ width: `${p}%` }} />
                          </span>
                        )}
                      </span>
                      {show ? (
                        <span className="shrink-0 text-right">
                          <span className="block font-display text-xl tabular-nums text-brand-deep">
                            {formatNumber(attempt.totalScore, locale)}/{formatNumber(attempt.maxScore, locale)}
                          </span>
                          <span className="text-xs text-muted-foreground">{formatNumber(p, locale)}%</span>
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-warning">
                          <Hourglass className="size-3.5" /> {status}
                        </span>
                      )}
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl text-brand-deep">{t.dashboard.saved}</h2>
          {saved.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.dashboard.noSaved}</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((a) => (
                <ArticleCard key={a.id} a={a} locale={locale} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function requestTime() {
  return Date.now();
}

/** The last 28 days as yyyy-mm-dd in Dhaka time, oldest first. */
function days28() {
  const base = Date.now() + 6 * 3600_000;
  return Array.from({ length: 28 }, (_, i) => new Date(base - (27 - i) * 86_400_000).toISOString().slice(0, 10));
}
