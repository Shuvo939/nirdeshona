import type { Metadata } from "next";
import { Award, BookOpenCheck, Compass, GraduationCap, Heart, NotebookPen, TrendingUp } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CourseList, EmptyBox, StatCard } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myCourses, myNotes, myWishlist } from "@/lib/courses";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

type Tab = "all" | "progress" | "done" | "wishlist";

export default async function MyCoursesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/courses">) {
  const { lang } = await params;
  const tabParam = (await searchParams).tab;
  const tab: Tab = tabParam === "progress" || tabParam === "done" || tabParam === "wishlist" ? tabParam : "all";
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/courses`);
  const t = getDict(lang);
  const [courses, wishlist, notes] = await Promise.all([myCourses(user.id).catch(() => []), myWishlist(user.id).catch(() => []), myNotes(user.id).catch(() => [])]);
  const going = courses.filter((c) => !c.completedAt);
  const done = courses.filter((c) => c.completedAt);
  const P = t.dashboard.pages;
  const shown = tab === "progress" ? going : tab === "done" ? done : courses;
  const lessonsDone = courses.reduce((a, c) => a + c.done, 0);
  const avg = courses.length ? Math.round(courses.reduce((a, c) => a + (c.total ? c.done / c.total : 0), 0) / courses.length * 100) : 0;
  const stats = [
    { label: P.enrolled, value: formatNumber(courses.length, lang), icon: <GraduationCap className="size-5" />, tint: "tint-green" },
    { label: P.completed, value: formatNumber(done.length, lang), icon: <Award className="size-5" />, tint: "tint-amber" },
    { label: P.lessonsDone, value: formatNumber(lessonsDone, lang), icon: <BookOpenCheck className="size-5" />, tint: "tint-blue" },
    { label: P.avgProgress, value: `${formatNumber(avg, lang)}%`, icon: <TrendingUp className="size-5" />, tint: "tint-violet" },
  ];
  const tabs: [Tab, string, number][] = [
    ["all", P.all, courses.length],
    ["progress", P.inProgress, going.length],
    ["done", P.completed, done.length],
    ["wishlist", P.wishlist, wishlist.length],
  ];
  const labels = { lessons: t.courses.lessons, continue: t.courses.continue, start: t.courses.start, viewCertificate: t.courses.viewCertificate };
  return (
    <>
      <PageHero title={t.courses.myCourses} text={t.dashboard.pages.coursesText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.courses }]}>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={href(lang, "/courses")} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft">
            <Compass className="size-4" /> {t.courses.browse}
          </Link>
          {notes.length > 0 && (
            <Link href={href(lang, "/dashboard/notes")} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-soft">
              <NotebookPen className="size-4" /> {P.notes} <span className="text-muted-foreground">{formatNumber(notes.length, lang)}</span>
            </Link>
          )}
        </div>
      </PageHero>
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        {courses.length > 0 && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((x) => (
              <StatCard key={x.label} icon={x.icon} tint={x.tint} label={x.label} value={x.value} />
            ))}
          </div>
        )}

        <nav className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-fit sm:rounded-full sm:bg-card sm:p-1.5 sm:shadow-soft">
          {tabs.map(([key, label, count]) => (
            <Link
              key={key}
              href={href(lang, `/dashboard/courses${key === "all" ? "" : `?tab=${key}`}`)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition",
                tab === key ? "bg-foreground text-background" : "bg-card text-foreground/80 shadow-soft hover:bg-muted sm:shadow-none",
              )}
            >
              {label} <span className={cn("text-xs tabular-nums", tab === key ? "opacity-70" : "text-muted-foreground")}>{formatNumber(count, lang)}</span>
            </Link>
          ))}
        </nav>

        {tab !== "wishlist" &&
          (shown.length === 0 ? (
            <EmptyBox>
              <GraduationCap className="mx-auto mb-2 size-8" />
              {courses.length === 0 ? t.courses.noCourses : P.noMatch}{" "}
              <Link href={href(lang, "/courses")} className="font-semibold underline">
                {t.courses.browse}
              </Link>
            </EmptyBox>
          ) : (
            <CourseList items={shown} locale={lang} labels={labels} />
          ))}

        {(tab === "wishlist" || (tab === "all" && wishlist.length > 0)) && (
          <section>
            {tab === "all" && (
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                {t.courses.wishlist}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{formatNumber(wishlist.length, lang)}</span>
              </h2>
            )}
            {wishlist.length === 0 ? (
              <EmptyBox>{P.none}</EmptyBox>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {wishlist.map((w) => (
                  <li key={w.id}>
                    <Link
                      href={href(lang, `/courses/${w.slug}`)}
                      className="flex min-h-16 items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft transition hover:shadow-hover"
                    >
                      <span className="tint-rose grid size-10 shrink-0 place-items-center rounded-xl">
                        <Heart className="size-4 fill-current" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{w.title}</span>
                        {w.subtitle && <span className="line-clamp-1 text-sm text-muted-foreground">{w.subtitle}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
