import type { Metadata } from "next";
import { Award, BookOpen, ChartNoAxesColumn, CheckCircle2, ChevronDown, ClipboardCheck, Clock, Infinity as InfinityIcon, Layers, Lock, Star, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { CourseCover } from "@/components/course/course-cover";
import { KIND_ICON, minutesLabel, Stars } from "@/components/course/course-card";
import { EnrollButton, ReviewForm, WishlistButton } from "@/components/course/course-client";
import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { completedLessonIds, courseNumbers, getCourse, getCurriculum, getEnrollment, isWishlisted, listReviews, ratingBreakdown } from "@/lib/courses";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

async function load(slug: string) {
  const row = await getCourse(decodeURIComponent(slug)).catch(() => null);
  return row;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const row = await load(slug);
  if (!row || row.course.status !== "published") return { robots: { index: false } };
  return { title: row.course.title, description: row.course.subtitle ?? undefined, alternates: { canonical: `/${lang}/courses/${row.course.slug}` } };
}

export default async function CoursePage({ params }: PageProps<"/[lang]/courses/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const row = await load(slug);
  const user = await getSessionUser();
  if (!row) notFound();
  const { course } = row;
  const staff = !!user && roleAtLeast(user.role, "teacher");
  if (course.status !== "published" && !staff) notFound();

  const t = getDict(locale);
  const [curriculum, numbers, reviews, breakdown, enrollment, saved] = await Promise.all([
    getCurriculum(course.id),
    courseNumbers(course.id),
    listReviews(course.id),
    ratingBreakdown(course.id),
    user ? getEnrollment(user.id, course.id) : null,
    user ? isWishlisted(user.id, course.id) : false,
  ]);
  const done = user && enrollment ? await completedLessonIds(user.id, course.id) : new Set<string>();
  const lessons = curriculum.flatMap((m) => m.lessons);
  const minutes = lessons.reduce((s, l) => s + l.minutes, 0);
  const quizzes = lessons.filter((l) => l.kind === "quiz").length;
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;
  const first = lessons[0];
  const resume = enrollment?.lastLessonId && lessons.some((l) => l.id === enrollment.lastLessonId) ? enrollment.lastLessonId : (lessons.find((l) => !done.has(l.id))?.id ?? first?.id);
  const learn = (id: string) => href(locale, `/courses/${course.slug}/learn/${id}`);
  const self = href(locale, `/courses/${course.slug}`);
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const instructor = course.instructorName ?? row.instructor;
  const totalReviews = breakdown.reduce((a, b) => a + b, 0);

  const cta = (
    <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-float">
      <CourseCover title={course.title} coverKey={course.coverKey} seed={course.slug} className="aspect-[16/9] rounded-2xl" />
      {enrollment ? (
        <>
          <div>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-semibold">{t.courses.progress}</span>
              <span className="tabular-nums">{formatNumber(pct, locale)}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {resume && (
            <Link href={learn(resume)} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft">
              {done.size === 0 ? t.courses.start : enrollment.completedAt ? t.courses.review : t.courses.continue}
            </Link>
          )}
          <Link href={href(locale, `/courses/${course.slug}/progress`)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold hover:border-primary">
            <ChartNoAxesColumn className="size-4" /> {t.courses.myProgress}
          </Link>
        </>
      ) : user ? (
        first && <EnrollButton courseId={course.id} label={t.courses.enroll} busyLabel={t.courses.enrolling} firstLessonHref={learn(first.id)} loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)} />
      ) : (
        <Link href={href(locale, `/login?next=${encodeURIComponent(self)}`)} className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          {t.courses.loginToEnroll}
        </Link>
      )}
      {!enrollment && (
        <WishlistButton
          courseId={course.id}
          initial={saved}
          signedIn={!!user}
          loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)}
          labels={{ add: t.courses.wishlistAdd, saved: t.courses.wishlistSaved }}
        />
      )}
      <div>
        <p className="mb-2 text-sm font-semibold">{t.courses.includes}</p>
        <ul className="flex flex-col gap-2 text-sm text-foreground/85">
          <li className="flex items-center gap-2">
            <Clock className="size-4 text-primary" /> {minutesLabel(minutes, locale)}
          </li>
          <li className="flex items-center gap-2">
            <BookOpen className="size-4 text-primary" /> {formatNumber(lessons.length, locale)} {t.courses.lessons}
          </li>
          {quizzes > 0 && (
            <li className="flex items-center gap-2">
              <ClipboardCheck className="size-4 text-primary" /> {formatNumber(quizzes, locale)} {t.courses.quizzes}
            </li>
          )}
          {course.certificate && (
            <li className="flex items-center gap-2">
              <Award className="size-4 text-primary" /> {t.courses.certificateIncluded}
            </li>
          )}
          <li className="flex items-center gap-2">
            <InfinityIcon className="size-4 text-primary" /> {t.courses.lifetime}
          </li>
        </ul>
      </div>
    </div>
  );

  return (
    <>
      <PageHero
        title={course.title}
        text={course.subtitle}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.courses.title, href: href(locale, "/courses") }, { label: course.title }]}
        eyebrow={
          <Eyebrow>
            <Layers className="size-3.5" /> {t.courses.difficulty[course.difficulty]} · {t.courses.free}
          </Eyebrow>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {numbers.rating !== null && (
            <span className="inline-flex items-center gap-1.5">
              <b className="text-warning">{formatNumber(numbers.rating, locale)}</b> <Stars value={numbers.rating} />
              <span className="text-muted-foreground">
                ({formatNumber(numbers.reviews, locale)} {t.courses.reviews})
              </span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-4" /> {formatNumber(numbers.students, locale)} {t.courses.students}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Clock className="size-4" /> {minutesLabel(minutes, locale)}
          </span>
          {instructor && (
            <span className="inline-flex items-center gap-2 font-medium">
              <UserAvatar name={instructor} image={row.instructorImage} className="size-7 text-xs" /> {instructor}
            </span>
          )}
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
          {course.outcomes.length > 0 && (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl text-brand-deep">{t.courses.outcomes}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.outcomes.map((o) => (
                  <li key={o} className="flex gap-2.5 text-[0.95rem]">
                    <CheckCircle2 className="mt-1 size-4 shrink-0 text-success" /> {o}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-2xl text-brand-deep">{t.courses.curriculum}</h2>
              <p className="text-sm text-muted-foreground">
                {formatNumber(curriculum.length, locale)} {t.courses.modules} · {formatNumber(lessons.length, locale)} {t.courses.lessons} · {minutesLabel(minutes, locale)}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              {curriculum.map((m, mi) => {
                const mMin = m.lessons.reduce((s, l) => s + l.minutes, 0);
                const mDone = m.lessons.filter((l) => done.has(l.id)).length;
                return (
                  <details key={m.id} open={mi === 0} className="group overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary font-semibold text-primary">{formatNumber(mi + 1, locale)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{m.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatNumber(m.lessons.length, locale)} {t.courses.lessons} · {minutesLabel(mMin, locale)}
                          {enrollment && ` · ${formatNumber(mDone, locale)}/${formatNumber(m.lessons.length, locale)}`}
                        </span>
                      </span>
                      <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                    </summary>
                    <ul className="border-t border-border">
                      {m.lessons.map((l) => {
                        const I = KIND_ICON[l.kind];
                        const open = !!enrollment || l.preview || staff;
                        const body = (
                          <>
                            {done.has(l.id) ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <I className="size-5 shrink-0 text-primary/70" />}
                            <span className="min-w-0 flex-1">
                              <span className="block text-[0.95rem]">{l.title}</span>
                              <span className="text-xs text-muted-foreground">
                                {t.courses.kinds[l.kind]} · {formatNumber(l.minutes, locale)} {t.courses.minutes}
                              </span>
                            </span>
                            {l.preview && !enrollment && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-warning">{t.courses.preview}</span>}
                            {!open && <Lock className="size-4 shrink-0 text-muted-foreground" />}
                          </>
                        );
                        return (
                          <li key={l.id} className="border-b border-border last:border-0">
                            {open ? (
                              <Link href={learn(l.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/60">
                                {body}
                              </Link>
                            ) : (
                              <div className="flex items-center gap-3 px-5 py-3 opacity-80">{body}</div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          </section>

          {course.description && (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
              <h2 className="mb-3 text-xl text-brand-deep">{t.courses.about}</h2>
              <Markdown className="prose-nd">{course.description}</Markdown>
            </section>
          )}

          {course.requirements.length > 0 && (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl text-brand-deep">{t.courses.requirements}</h2>
              <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-[0.95rem] marker:text-primary">
                {course.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Reviews */}
          <section className="flex flex-col gap-4">
            <h2 className="text-2xl text-brand-deep">{t.courses.reviews}</h2>
            {totalReviews > 0 && (
              <div className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="text-center">
                  <p className="font-display text-5xl text-warning">{formatNumber(numbers.rating ?? 0, locale)}</p>
                  <Stars value={numbers.rating ?? 0} className="justify-center" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatNumber(totalReviews, locale)} {t.courses.reviews}
                  </p>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {breakdown.map((n, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <span className="w-4 text-right tabular-nums">{formatNumber(5 - i, locale)}</span>
                      <Star className="size-3.5 fill-accent text-accent" />
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${totalReviews ? (n / totalReviews) * 100 : 0}%` }} />
                      </span>
                      <span className="w-6 text-xs tabular-nums text-muted-foreground">{formatNumber(n, locale)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {enrollment && (
              <ReviewForm
                courseId={course.id}
                initial={mine ? { rating: mine.rating, body: mine.body ?? "" } : null}
                labels={{ rate: t.courses.rate, placeholder: t.courses.reviewPh, submit: t.courses.submitReview, saved: t.courses.reviewSaved }}
              />
            )}
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.courses.noReviews}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {reviews.map((r) => (
                  <li key={r.userId} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={r.name} image={r.image} className="size-9 text-sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{r.name.split(" ")[0]}</p>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Stars value={r.rating} /> {formatDate(r.createdAt, locale)}
                        </p>
                      </div>
                    </div>
                    {r.body && <p className="mt-3 text-[0.95rem] leading-relaxed">{r.body}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className={cn("order-1 lg:order-2")}>
          <div className="lg:sticky lg:top-24">{cta}</div>
        </aside>
      </div>
    </>
  );
}
