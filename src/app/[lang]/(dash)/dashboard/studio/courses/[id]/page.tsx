import type { Metadata } from "next";
import { ArrowUpRight, Star } from "@/components/icons";
import { notFound } from "next/navigation";

import { StudioCourseForm, StudioCurriculum } from "@/components/studio/course-editor";
import { NewsManager } from "@/components/course/news-manager";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { courseAnalytics } from "@/lib/courses";
import { courseNewsFresh } from "@/lib/courses/news";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioCurriculum } from "@/lib/studio";
import { studioCourse } from "@/lib/studio/courses";
import { requireTeacher } from "@/lib/studio/guard";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const TABS = ["curriculum", "details", "news", "learners"] as const;

/** Studio → one of my courses: curriculum (modules and lessons), details, learners. */
export default async function StudioCourse({ params, searchParams }: PageProps<"/[lang]/dashboard/studio/courses/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const here = `/${lang}/dashboard/studio/courses/${id}`;
  const user = await requireTeacher(lang, here);
  const data = await studioCourse(user, id);
  if (!data) notFound();
  const sp = await searchParams;
  const tab = TABS.find((x) => x === sp.tab) ?? "curriculum";
  const t = getDict(lang);
  const C = t.studio.cs;
  const n = (v: number) => formatNumber(v, lang);
  const { course, modules, students, reviews } = data;
  const base = `/${lang}/dashboard/studio/courses`;
  const lessons = modules.reduce((a, m) => a + m.lessons.length, 0);
  const counts = { curriculum: lessons, details: null, news: null, learners: students };

  return (
    <>
      <PageHero compact title={course.title} crumbs={[{ label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: C.title, href: base }, { label: course.title }]}>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className={cn("rounded-full px-3 py-1 font-semibold", course.status === "published" ? "bg-success-soft text-success" : "bg-primary text-primary-foreground")}>{C.status[course.status as keyof typeof C.status] ?? course.status}</span>
          <Link href={`/${course.locale}/courses/${course.slug}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium ring-1 ring-border hover:bg-muted">
            {course.status === "published" ? C.publicPage : C.preview} <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </PageHero>

      <div className="flex flex-col gap-4 px-4 lg:px-0">
        <nav className="grid grid-cols-4 gap-1 rounded-full bg-card p-1 shadow-soft">
          {TABS.map((k) => (
            <Link key={k} href={`${here}?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("flex h-10 items-center min-w-0 justify-center gap-1 rounded-full px-1 text-[13px] font-semibold transition sm:text-sm", tab === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
              {C.tabs[k]}
              {counts[k] != null && <span className="tabular-nums opacity-70">{n(counts[k]!)}</span>}
            </Link>
          ))}
        </nav>

        {tab === "curriculum" && <StudioCurriculum L={C} courseId={course.id} modules={modules} lessonBase={`${here}/lessons`} locale={lang} />}

        {tab === "details" && <StudioCourseForm L={C} levels={await studioCurriculum(lang)} course={course} base={base} locale={lang} />}

        {tab === "news" && <NewsManager courseId={course.id} initial={await courseNewsFresh(course.id)} locale={lang} />}

        {tab === "learners" && <Learners lang={lang} courseId={course.id} pass={course.passPercent} reviews={reviews} />}
      </div>
    </>
  );
}

async function Learners({ lang, courseId, pass, reviews }: { lang: "bn" | "en"; courseId: string; pass: number; reviews: { review: { userId: string; rating: number; body: string | null; hidden: boolean; updatedAt: Date }; name: string }[] }) {
  const t = getDict(lang);
  const C = t.studio.cs;
  const n = (v: number) => formatNumber(v, lang);
  const s = await courseAnalytics(courseId, pass);
  const rate = (x: number) => (s.enrolled ? Math.round((x / s.enrolled) * 100) : 0);
  return (
    <>
      <section className="sheet flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              [C.enrolled, s.enrolled, null],
              [C.started, s.started, rate(s.started)],
              [C.finished, s.finished, rate(s.finished)],
              [C.active7, s.active7, rate(s.active7)],
            ] as const
          ).map(([k, v, r]) => (
            <div key={k} className="rounded-2xl bg-muted/60 p-3">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="text-xl font-bold tabular-nums">
                {n(v)}
                {r !== null && <span className="ml-1 text-sm font-semibold text-muted-foreground">{n(r)}%</span>}
              </dd>
            </div>
          ))}
        </dl>
        {s.enrolled === 0 ? (
          <p className="text-sm text-muted-foreground">{C.noLearners}</p>
        ) : (
          <div>
            <p className="mb-2 text-sm font-semibold">{C.stop}</p>
            <ol className="flex flex-col gap-2 text-sm">
              {s.lessons.map((l, i) => (
                <li key={l.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)_3rem] items-center gap-2">
                  <span className="text-right text-xs tabular-nums text-muted-foreground">{n(i + 1)}</span>
                  <span className="min-w-0">
                    <span className="block truncate">{l.title}</span>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${rate(l.done)}%` }} />
                    </span>
                  </span>
                  <span className="text-right text-xs tabular-nums">{n(rate(l.done))}%</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
      <section className="sheet flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <h2 className="font-semibold">
          {C.reviews} ({n(reviews.length)})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">{C.noReviews}</p>
        ) : (
          <ul className="divide-y divide-border">
            {reviews.map(({ review, name }) => (
              <li key={review.userId} className={cn("flex items-start gap-3 py-3 text-sm", review.hidden && "opacity-60")}>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                  <Star className="size-4 fill-accent text-accent" /> {n(review.rating)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {name} <span className="text-xs font-normal text-muted-foreground">· {formatDate(review.updatedAt, lang)}</span>
                  </p>
                  {review.body && <p>{review.body}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
