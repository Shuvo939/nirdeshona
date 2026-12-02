import type { Metadata } from "next";
import { GraduationCap, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CourseCard } from "@/components/course/course-card";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { listCourses } from "@/lib/courses";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/courses">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.courses.title, description: t.courses.subtitle, alternates: { canonical: `/${lang}/courses` } };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

export default async function CoursesPage({ params, searchParams }: PageProps<"/[lang]/courses">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const difficulty = one(sp.level);
  const q = one(sp.q)?.slice(0, 60);
  const t = getDict(locale);
  const [items, all] = await Promise.all([listCourses(locale, { difficulty, q }), difficulty || q ? listCourses(locale) : Promise.resolve(null)]);
  const total = (all ?? items).length;
  const lessons = (all ?? items).reduce((s, c) => s + c.lessons, 0);
  const link = (d?: string) => href(locale, `/courses${d ? `?level=${d}` : ""}`);
  const chip = (on: boolean) => cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40");

  return (
    <>
      <PageHero
        title={t.courses.title}
        text={t.courses.subtitle}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.courses.title }]}
        aside={
          <IconArt>
            <GraduationCap className="size-[38%]" />
          </IconArt>
        }
      >
        <HeroStats
          items={[
            { icon: <GraduationCap className="size-4" />, label: `${formatNumber(total, locale)} ${t.courses.title}` },
            { icon: <Search className="size-4" />, label: `${formatNumber(lessons, locale)} ${t.courses.lessons}` },
          ]}
        />
        <form action={href(locale, "/courses")} method="get" className="mt-5 flex max-w-xl items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-4 shadow-soft focus-within:border-primary">
          {difficulty && <input type="hidden" name="level" value={difficulty} />}
          <Search className="size-4 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.courses.search} aria-label={t.courses.search} className="h-10 min-w-0 flex-1 bg-transparent outline-none" />
          <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.ui.search}</button>
        </form>
      </PageHero>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
        <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Link href={link()} className={chip(!difficulty)}>
            {t.courses.all}
          </Link>
          {(["beginner", "intermediate", "advanced"] as const).map((d) => (
            <Link key={d} href={link(d)} className={chip(difficulty === d)}>
              {t.courses.difficulty[d]}
            </Link>
          ))}
        </nav>
        {items.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={difficulty || q ? t.courses.noMatch : t.courses.empty} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <CourseCard key={c.id} c={c} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
