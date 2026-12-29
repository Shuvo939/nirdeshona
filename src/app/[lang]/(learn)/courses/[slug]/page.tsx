import { SideRight, SideShell } from "@/components/ui/side-shell";
import { CurriculumList } from "@/components/course/curriculum-list";
import { CurriculumSearch } from "@/components/course/player-client";
import { AdSlot } from "@/components/ads/ad-slot";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Award, BookOpen, ChartNoAxesColumn, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Clock, Code2, FlaskConical, GraduationCap, Infinity as InfinityIcon, ListChecks, Lock, MessageSquareText, Smartphone, Star, Users } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { CourseCover } from "@/components/course/course-cover";
import { KIND_ICON, minutesLabel, Stars } from "@/components/course/course-card";
import { EnrollButton, StickyEnrollBar, WishlistButton } from "@/components/course/course-client";
import { PlayerPanels } from "@/components/course/player-panels";
import { NewsList } from "@/components/course/panel-news";
import { NewsTabDot } from "@/components/course/panels";
import { CourseReviews } from "@/components/course/reviews";
import { CoursePersonal } from "@/components/course/course-personal";
import { FeatureGuide } from "@/components/course-kit/features";
import { Segments } from "@/components/course-kit/segments";
import { CourseTopBar } from "@/components/course/course-top-bar";
import { HeaderAccount } from "@/components/layout/header-account";
import { JsonLd } from "@/components/seo/json-ld";
import { publicUrl } from "@/lib/storage/url";
import { courseLd } from "@/lib/seo/json-ld";
import { UserAvatar } from "@/components/ui/user-avatar";
import { FollowPerson } from "@/components/people/follow-person";
import { VisitMark } from "@/components/feed/visit-mark";
import { studyTopicsOf } from "@/lib/feed/topics";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { termText } from "@/lib/i18n/shop";
import { termOf } from "@/lib/purchases/rules";
import { courseTier, hasPro, lessonIsPro, lessonOpen } from "@/lib/courses/access";
import { builtinHome, builtinLessonPath } from "@/lib/courses/builtin";
import { newestNews } from "@/lib/courses/news";
import { CHECK_SLUG } from "@/lib/ict/chapter-check";
import { kitContent } from "@/lib/course-kit/all";
import { totalsOf } from "@/lib/course-kit/content";
import { isKitId, lessonPathOf } from "@/lib/course-kit/kit";
import { completedLessonIds, courseNumbers, getCourse, getCurriculum, getEnrollment, instructorStats, isWishlisted, listReviews } from "@/lib/courses";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { ICT_FEATURES } from "@/lib/i18n/ict-features";
import { profileHref } from "@/lib/profile/link";
import { cn, href } from "@/lib/utils";

/** A chapter's own page or check, around its lessons in the content list. */
function ChapterRow({ href: to, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <li className="border-b border-border last:border-0">
      <Link href={to} className="flex min-h-12 items-center gap-3 px-5 py-2.5 text-[0.95rem] font-semibold hover:bg-muted/60">
        {icon}
        <span className="min-w-0 flex-1">{label}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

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
  const { headerKit } = await import("@/components/layout/header");
  const { accountLabels } = await headerKit(locale);
  const kit = course.builtin && isKitId(course.builtin) ? course.builtin : null;
  const totalChecks = kit ? totalsOf(await kitContent(kit)).checks : null;
  const [curriculum, numbers, reviews, enrollment, saved, teacher, tier, newsAt] = await Promise.all([
    getCurriculum(course.id),
    courseNumbers(course.id),
    listReviews(course.id, { viewerId: user?.id, staff }),
    user ? getEnrollment(user.id, course.id) : null,
    user ? isWishlisted(user.id, course.id) : false,
    course.instructorId ? instructorStats(course.instructorId) : null,
    staff ? ("pro" as const) : courseTier(user?.id, course.id),
    newestNews(course.id).catch(() => null),
  ]);
  const done = user && enrollment ? await completedLessonIds(user.id, course.id) : new Set<string>();
  const lessons = curriculum.flatMap((m) => m.lessons);
  const minutes = lessons.reduce((s, l) => s + l.minutes, 0);
  const quizzes = lessons.filter((l) => l.kind === "quiz").length;
  // Nothing finished and no lesson opened yet: "start", else "continue".
  const fresh = done.size === 0 && !enrollment?.lastLessonId;
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;
  const first = lessons[0];
  const resume = enrollment?.lastLessonId && lessons.some((l) => l.id === enrollment.lastLessonId) ? enrollment.lastLessonId : (lessons.find((l) => !done.has(l.id))?.id ?? first?.id);
  // A built-in course has its own home: "start" goes there until a lesson has been opened.
  const home = builtinHome(course.builtin);
  const startHref = home && !enrollment?.lastLessonId ? href(locale, home) : null;
  const keyOf = new Map(lessons.map((l) => [l.id, l.builtinKey]));
  // A built-in course (HSC ICT) has its own lesson pages; the rest open in the course player.
  const learn = (id: string) => href(locale, builtinLessonPath(course.builtin, keyOf.get(id)) ?? `/courses/${course.slug}/learn/${id}`);
  const sells = hasPro(course.access, lessons, course.proFeatures);
  const accessLabel = course.access === "pro" ? t.courses.pro : course.access === "mixed" ? t.courses.mixed : t.courses.free;
  const self = href(locale, `/courses/${course.slug}`);
  const instructor = course.instructorName ?? row.instructor;

  // Shown with a lock in the sidebar: Pro lessons, and what needs enrolling.
  const shut = new Set(lessons.filter((l) => !(staff || l.preview || ((!!enrollment || !!course.builtin) && lessonOpen(course.access, l, tier)))).map((l) => l.id));

  const cta = (
    <div id="course-cta" className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
      <CourseCover coverKey={course.coverKey} seed={course.slug} category={course.category} className="hidden" />
      {enrollment ? (
        <div className="flex flex-col gap-4 max-lg:hidden">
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
            <Link href={startHref ?? learn(resume)} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft">
              {fresh ? t.courses.start : enrollment.completedAt ? t.courses.review : t.courses.continue}
            </Link>
          )}
          <Link href={href(locale, `/courses/${course.slug}/progress`)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold">
            <ChartNoAxesColumn className="size-4" /> {t.courses.myProgress}
          </Link>
        </div>
      ) : user ? (
        first && <EnrollButton courseId={course.id} label={t.courses.enroll} busyLabel={t.courses.enrolling} firstLessonHref={home ? href(locale, home) : learn(first.id)} loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)} />
      ) : (
        <Link href={href(locale, `/login?next=${encodeURIComponent(self)}`)} className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          {t.courses.loginToEnroll}
        </Link>
      )}
      {sells && (
        <div className="rounded-2xl bg-muted/60 p-4">
          {tier === "pro" ? (
            <p className="text-sm font-semibold text-success">{t.courses.proActive}</p>
          ) : (
            <>
              <p className="text-sm font-semibold">{t.courses.proLockedText}</p>
              {course.priceBdt ? (
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="text-xs text-muted-foreground">{t.courses.priceFor}</span>
                  <b className="text-2xl tabular-nums">৳{formatNumber(course.priceBdt, locale)}</b>
                  {course.compareBdt && course.compareBdt > course.priceBdt && <s className="text-sm text-muted-foreground">৳{formatNumber(course.compareBdt, locale)}</s>}
                </p>
              ) : null}
              {course.priceBdt ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {termText(termOf(course), locale)}. {t.courses.orPlan}
                </p>
              ) : null}
              <Link href={href(locale, `/pricing?course=${encodeURIComponent(course.slug)}`)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
                {t.courses.getPro}
              </Link>
            </>
          )}
        </div>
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
      <div className="max-lg:hidden">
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
            <InfinityIcon className="size-4 text-primary" /> {sells ? termText(termOf(course), locale) : t.courses.lifetime}
          </li>
        </ul>
      </div>
    </div>
  );

  const T = t.courses.tabs;
  const personal = user && <CoursePersonal locale={locale} t={t} name={user.name} userId={user.id} course={course} curriculum={curriculum} enrollment={enrollment} startHref={startHref} />;
  // A built-in course's module is a chapter with a page and a check of its own.
  const chapterOf = (m: (typeof curriculum)[number]) => (kit ? lessonPathOf(m.lessons[0]?.builtinKey ?? null).split("/").slice(0, 3).join("/") : null);
  const openModule = Math.max(0, curriculum.findIndex((m) => m.lessons.some((l) => l.id === enrollment?.lastLessonId)));
  const about = {
    id: "about",
    label: T.about,
    panel: (
      <div className="flex flex-col gap-6">
        {!enrollment && personal}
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

        {course.builtin && (
          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h2 className="text-2xl text-brand-deep">{t.courses.insideTitle}</h2>
              {/* A plain link: the tabs listen for the address's # changing. */}
              <a href="#features" className="inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-4">
                {ICT_FEATURES[locale].all}
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {(
                [
                  [BookOpen, t.courses.inside.lessons],
                  [ListChecks, t.courses.inside.practice],
                  [FlaskConical, t.courses.inside.labs],
                  [Code2, t.courses.inside.code],
                  [ClipboardCheck, t.courses.inside.tests],
                  [GraduationCap, t.courses.inside.tutor],
                  [ChartNoAxesColumn, t.courses.inside.notes],
                  [Award, t.courses.inside.certificate],
                ] as const
              ).map(([I, [h, d]]) => (
                <div key={h} className="flex flex-col gap-2 rounded-3xl bg-card p-3.5 shadow-soft sm:flex-row sm:gap-3 sm:p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-foreground text-background sm:size-11">
                    <I className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold leading-snug">{h}</span>
                    <span className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-muted-foreground sm:text-sm">{d}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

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

        {/* The instructor, as on course sites people know: who teaches, how much, and how it went. */}
        {instructor && course.instructorId && teacher && (
          <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-xl text-brand-deep">{t.courses.instructorTitle}</h2>
            <div className="mt-4 flex items-center gap-4">
              <UserAvatar name={instructor} image={row.instructorImage} className="size-16 text-xl" />
              <div className="min-w-0">
                <Link href={profileHref(locale, { id: course.instructorId, username: row.instructorUsername })} className="text-lg font-bold hover:underline">
                  {instructor}
                </Link>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {teacher.rating !== null && (
                    <li className="inline-flex items-center gap-1">
                      <Star className="size-4 fill-warning text-warning" /> {formatNumber(teacher.rating, locale)}
                    </li>
                  )}
                  {teacher.reviews > 0 && (
                    <li className="inline-flex items-center gap-1">
                      <MessageSquareText className="size-4" /> {formatNumber(teacher.reviews, locale)} {t.courses.instructorReviews}
                    </li>
                  )}
                  <li className="inline-flex items-center gap-1">
                    <Users className="size-4" /> {formatNumber(teacher.students, locale)} {t.courses.instructorStudents}
                  </li>
                  <li className="inline-flex items-center gap-1">
                    <BookOpen className="size-4" /> {formatNumber(teacher.courses, locale)} {t.courses.instructorCourses}
                  </li>
                </ul>
              </div>
            </div>
            {teacher.bio && <p className="mt-4 whitespace-pre-line text-[0.95rem] leading-relaxed text-foreground/85">{teacher.bio}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <FollowPerson userId={course.instructorId} locale={locale} loginHref={href(locale, `/login?next=${encodeURIComponent(self)}`)} labels={t.people} />
              <Link
                href={profileHref(locale, { id: course.instructorId, username: row.instructorUsername })}
                className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"
              >
                {t.courses.instructorProfile}
              </Link>
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-2xl text-brand-deep">{t.courses.faqTitle}</h2>
          <div className="flex flex-col gap-2">
            {t.courses.faq.map(([q, a]) => (
              <details key={q} className="group rounded-3xl bg-card shadow-soft">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{q}</span>
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-4 text-[15px] leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

      </div>
    ),
  };
  const content = {
    id: "content",
    label: T.content,
    panel: (
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-2xl text-brand-deep">{t.courses.curriculum}</h2>
          <p className="text-sm text-muted-foreground">
            {formatNumber(curriculum.length, locale)} {t.courses.modules} · {formatNumber(lessons.length, locale)} {t.courses.lessons} · {minutesLabel(minutes, locale)}
          </p>
        </div>
        {course.sequential && (
          <p className="mb-3 flex items-center gap-2 rounded-2xl bg-muted/60 px-4 py-2.5 text-sm text-muted-foreground">
            <Lock className="size-4 shrink-0" /> {t.courses.sequentialNote}
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          {curriculum.map((m, mi) => {
            const mMin = m.lessons.reduce((s, l) => s + l.minutes, 0);
            const mDone = m.lessons.filter((l) => done.has(l.id)).length;
            return (
              <details key={m.id} open={mi === openModule} className="group overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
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
                  {chapterOf(m) && <ChapterRow href={href(locale, chapterOf(m)!)} icon={<BookOpen className="size-5 shrink-0" />} label={t.courses.chapterPage} />}
                  {m.lessons.map((l) => {
                    const I = KIND_ICON[l.kind];
                    const isPro = lessonIsPro(course.access, l);
                    // A built-in course's lessons are public pages: readable before enrolling (Pro ones only to Pro learners).
                    const open = staff || l.preview || ((!!enrollment || !!course.builtin) && lessonOpen(course.access, l, tier));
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
                        {isPro && <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">{t.courses.pro}</span>}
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
                  {chapterOf(m) && <ChapterRow href={href(locale, `${chapterOf(m)}/${CHECK_SLUG}`)} icon={<ListChecks className="size-5 shrink-0" />} label={t.courses.chapterCheck} />}
                </ul>
              </details>
            );
          })}
        </div>
      </section>
    ),
  };
  const reviewTab = {
    id: "reviews",
    label: numbers.reviews ? `${T.reviews} ${formatNumber(numbers.reviews, locale)}` : T.reviews,
    panel: (
      <CourseReviews
        courseId={course.id}
        reviews={reviews.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
          replyAt: r.replyAt?.toISOString() ?? null,
        }))}
        viewerId={user?.id ?? null}
        canReview={!!enrollment}
        staff={staff}
        locale={locale}
        labels={{ ...t.reviews, title: t.courses.reviews }}
      />
    ),
  };
  const features = kit ? [{ id: "features", label: T.features, panel: <FeatureGuide kit={kit} locale={locale} /> }] : [];
  // Read from the cache when the tab is first opened.
  const news = { id: "news", label: T.news, badge: <NewsTabDot courseId={course.id} newsAt={newsAt} />, lazy: true, panel: <NewsList courseId={course.id} locale={locale} /> };

  const topics = await studyTopicsOf(course.subjectId, course.levelId);
  return (
    <>
      <VisitMark topics={topics} />
      {course.status === "published" && (
        <JsonLd
          data={courseLd({
            url: self,
            title: course.title,
            description: course.subtitle ?? course.description?.slice(0, 300),
            image: publicUrl(course.coverKey),
            locale: course.locale,
            instructor,
            rating: numbers.rating,
            reviews: numbers.reviews,
            lessons: lessons.length,
            minutes,
            sold: course.access === "pro" ? { priceBdt: course.priceBdt } : null,
          })}
        />
      )}
      <CourseTopBar title={course.title} fallback={href(locale, "/courses")} labels={{ back: t.courses.back, share: t.courses.share, copied: t.courses.copied }} account={<HeaderAccount locale={locale} labels={accountLabels} />} />
      <PlayerPanels course={{ id: course.id, slug: course.slug, enrolled: !!enrollment, staff }} builtin={course.builtin} locale={locale} community={t.community} notes={t.notes} newsHash={false} />
      <SideShell
        label={t.courses.contents}
        sidebar={
          <div className="-mx-3 -my-4">
            <CurriculumSearch placeholder={t.courses.searchLessons} empty={t.courses.noLessonMatch}>
              <CurriculumList curriculum={curriculum} current={null} here={enrollment?.lastLessonId ?? null} done={done} locked={shut} learn={learn} locale={locale} />
            </CurriculumSearch>
          </div>
        }
      >
      <SideRight right={<div className="course-ui">{cta}</div>} label={t.courses.includes}>
      <main id="main" className="course-ui flex-1 pb-28 lg:pb-12">
      <section id="course-top" className="relative overflow-hidden bg-foreground text-background">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] [background-size:32px_32px]" aria-hidden />
        <div className="pointer-events-none absolute -left-24 bottom-[-6rem] size-72 rounded-full border-[36px] border-background/5" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:py-12 lg:px-6 min-[1536px]:grid-cols-[minmax(0,1fr)_20rem] min-[1536px]:items-center">
          <div className="min-w-0">
          <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-semibold opacity-70" aria-label="breadcrumb">
            <Link href={href(locale, "/courses")} className="hover:underline">{t.courses.title}</Link>
            {course.category && <><span>›</span><Link href={href(locale, `/courses?cat=${course.category}`)} className="hover:underline">{t.courses.shelves[course.category as keyof typeof t.courses.shelves]}</Link></>}
          </nav>
          <p className="flex flex-wrap gap-1.5 text-xs font-bold">
            <span className="rounded-full bg-background/15 px-2.5 py-1">{t.courses.difficulty[course.difficulty]}</span>
            <span className={cn("rounded-full px-2.5 py-1", course.access === "free" ? "bg-success text-white" : "bg-background text-foreground")}>{accessLabel}</span>
            {course.featured && <span className="rounded-full bg-accent px-2.5 py-1 text-on-accent">{t.courses.featured}</span>}
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">{course.title}</h1>
          {course.subtitle && <p className={cn("mt-3 max-w-2xl text-[15px] leading-relaxed opacity-85 sm:text-base", enrollment && "max-sm:hidden")}>{course.subtitle}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {numbers.rating !== null && (
              <span className="inline-flex items-center gap-1.5">
                <b className="text-warning">{formatNumber(numbers.rating, locale)}</b> <Stars value={numbers.rating} />
                <span className="opacity-70">({formatNumber(numbers.reviews, locale)})</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 opacity-80">
              <Users className="size-4" /> {formatNumber(numbers.students, locale)} {t.courses.students}
            </span>
            <span className="inline-flex items-center gap-1.5 opacity-80">
              <Clock className="size-4" /> {minutesLabel(minutes, locale)}
            </span>
            {instructor && (
              <span className="inline-flex items-center gap-2 font-semibold">
                <UserAvatar name={instructor} image={row.instructorImage} className="size-7 text-xs" /> {instructor}
              </span>
            )}
          </div>
          <dl className={cn("mt-6 grid max-w-2xl grid-cols-3 gap-2 sm:grid-cols-6", enrollment && "max-sm:hidden")}>
            {(
              [
                [BookOpen, formatNumber(lessons.length, locale), t.courses.highlights.lessons],
                [Clock, `${formatNumber(Math.max(1, Math.round(minutes / 60)), locale)} ${t.courses.hours}`, t.courses.highlights.hours],
                [ClipboardCheck, course.builtin ? formatNumber(totalChecks ?? quizzes, locale) : formatNumber(quizzes, locale), t.courses.highlights.quizzes],
                [Award, course.certificate ? "✓" : "—", t.courses.highlights.certificate],
                [Smartphone, "✓", t.courses.highlights.mobile],
                sells && course.accessUntil
                  ? ([Clock, formatDate(course.accessUntil, locale), t.courses.highlights.openUntil] as const)
                  : sells && course.accessDays
                    ? ([Clock, formatNumber(course.accessDays, locale), t.courses.highlights.openDays] as const)
                    : ([InfinityIcon, "∞", t.courses.highlights.lifetime] as const),
              ] as const
            ).map(([I, v, k]) => (
              <div key={k} className="rounded-2xl bg-background/10 px-2 py-2.5 text-center">
                <I className="mx-auto size-4 opacity-70" />
                <dd className="mt-1 truncate text-sm font-bold">{v}</dd>
                <dt className="truncate text-[10px] font-semibold opacity-70">{k}</dt>
              </div>
            ))}
          </dl>
          </div>
          <CourseCover coverKey={course.coverKey} seed={course.slug} category={course.category} className="aspect-[16/10] rounded-3xl shadow-2xl ring-1 ring-background/10 max-[1535.98px]:hidden" />
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-6 lg:px-6">
        {/* min-h: a short tab must not pull the page up from under the reader. */}
        <div className={cn("min-h-[70vh] min-w-0 lg:order-1", enrollment ? "order-1" : "order-2")}>
          <Segments
            scroll
            label={T.label}
            barClass="top-14 sm:top-16 sm:rounded-2xl sm:border"
            items={[
              ...(user && enrollment ? [{ id: "mine", label: T.mine, panel: personal }] : []),
              ...(enrollment ? [content, ...features, news, reviewTab, about] : [about, content, ...features, reviewTab, news]),
            ]}
          />
          <AdSlot slot="course-page" off={tier === "pro" || !!enrollment} />
        </div>

        {/* Phones, once enrolled: "my learning" has all of this except the way to Pro. */}
        <aside className={cn("xl:hidden", enrollment ? "order-2" : "order-1", enrollment && !(sells && tier !== "pro") && "max-lg:hidden")}>
          {cta}
        </aside>
      </div>

      </main>
      </SideRight>
      </SideShell>
      {/* Phones: once the enrol card has scrolled away, the main action stays at hand above the tab bar. */}
      <StickyEnrollBar
        watch={enrollment ? "course-top" : "course-cta"}
        title={course.title}
        action={
          enrollment
            ? resume
              ? { kind: "link", href: startHref ?? learn(resume), label: fresh ? t.courses.start : enrollment.completedAt ? t.courses.review : t.courses.continue }
              : null
            : user
              ? first
                ? { kind: "enroll", courseId: course.id, label: t.courses.enroll, busyLabel: t.courses.enrolling, firstLessonHref: home ? href(locale, home) : learn(first.id), loginHref: href(locale, `/login?next=${encodeURIComponent(self)}`) }
                : null
              : { kind: "link", href: href(locale, `/login?next=${encodeURIComponent(self)}`), label: t.courses.enroll }
        }
      />
    </>
  );
}
