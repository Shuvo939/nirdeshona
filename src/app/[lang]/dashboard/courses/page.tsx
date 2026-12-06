import type { Metadata } from "next";
import { Award, BookOpenCheck, GraduationCap, Heart, NotebookPen, TrendingUp } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CourseList, EmptyBox } from "@/components/dashboard/parts";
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
    { label: P.enrolled, value: formatNumber(courses.length, lang), icon: <GraduationCap className="size-4" /> },
    { label: P.completed, value: formatNumber(done.length, lang), icon: <Award className="size-4" /> },
    { label: P.lessonsDone, value: formatNumber(lessonsDone, lang), icon: <BookOpenCheck className="size-4" /> },
    { label: P.avgProgress, value: `${formatNumber(avg, lang)}%`, icon: <TrendingUp className="size-4" /> },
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
      <PageHero title={t.courses.myCourses} text={t.dashboard.pages.coursesText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.courses }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-10">
        {courses.length > 0 && (
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border shadow-soft sm:grid-cols-4">
            {stats.map((x) => (
              <li key={x.label} className="flex flex-col gap-1 bg-card p-4">
                <span className="text-2xl font-bold tabular-nums">{x.value}</span>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  {x.icon} {x.label}
                </span>
              </li>
            ))}
          </ul>
        )}

        <nav className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {tabs.map(([key, label, count]) => (
            <Link
              key={key}
              href={href(lang, `/dashboard/courses${key === "all" ? "" : `?tab=${key}`}`)}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium", tab === key ? "bg-foreground text-background" : "border border-border bg-card hover:border-foreground/30")}
            >
              {label} <span className="opacity-60">{formatNumber(count, lang)}</span>
            </Link>
          ))}
          {notes.length > 0 && (
            <Link href={href(lang, "/dashboard/notes")} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium hover:border-foreground/30">
              <NotebookPen className="size-4" /> {P.notes} <span className="opacity-60">{formatNumber(notes.length, lang)}</span>
            </Link>
          )}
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
            {tab === "all" && <h2 className="mb-3 text-xl">{t.courses.wishlist}</h2>}
            {wishlist.length === 0 ? (
              <EmptyBox>{P.none}</EmptyBox>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {wishlist.map((w) => (
                  <li key={w.id}>
                    <Link
                      href={href(lang, `/courses/${w.slug}`)}
                      className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft hover:border-foreground/30"
                    >
                      <Heart className="size-4 shrink-0 fill-danger text-danger" />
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
