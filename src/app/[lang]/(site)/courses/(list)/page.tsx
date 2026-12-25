import type { Metadata } from "next";
import { GraduationCap, Search } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CourseCard } from "@/components/course/course-card";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { COURSE_CATEGORIES, listCourses } from "@/lib/courses";
import { ictCourseCard, ictInList } from "@/lib/ict/find";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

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
  const category = one(sp.cat);
  const q = one(sp.q)?.slice(0, 60);
  const t = getDict(locale);
  const filtered = !!(difficulty || q || category);
  const [found, foundAll] = await Promise.all([listCourses(locale, { difficulty, q, category }), filtered ? listCourses(locale) : Promise.resolve(null)]);
  // The built-in HSC ICT course (lessons in code, not a `courses` row) leads the list where the filters allow it.
  const ict = ictCourseCard(locale);
  const items = ictInList({ difficulty, category, q }, locale) ? [ict, ...found] : found;
  const all = foundAll ? [ict, ...foundAll] : null;
  const perShelf = new Map<string, number>();
  for (const c of all ?? items) perShelf.set(c.category ?? "", (perShelf.get(c.category ?? "") ?? 0) + 1);
  const total = (all ?? items).length;
  const lessons = (all ?? items).reduce((s, c) => s + c.lessons, 0);
  const link = (p: { cat?: string; level?: string }) => {
    const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
    return href(locale, `/courses${qs ? `?${qs}` : ""}`);
  };
  const chip = (on: boolean) => cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card");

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
        <form action={href(locale, "/courses")} method="get" className="mt-5 flex max-w-xl items-center gap-2 search-field p-1.5 pl-4">
          {difficulty && <input type="hidden" name="level" value={difficulty} />}
          {category && <input type="hidden" name="cat" value={category} />}
          <Search className="size-4 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.courses.search} aria-label={t.courses.search} className="h-10 min-w-0 flex-1 bg-transparent outline-none" />
          <VoiceButton />
          <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.ui.search}</button>
        </form>
      </PageHero>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
        <div className="flex flex-col gap-2">
          {/* Shelves only when there is more than one to choose from (a lone "All" chip says nothing). */}
          {COURSE_CATEGORIES.some((c) => perShelf.get(c) || c === category) && (
          <nav aria-label={t.courses.title} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={link({ level: difficulty })} className={chip(!category)}>
              {t.courses.all}
            </Link>
            {COURSE_CATEGORIES.filter((c) => perShelf.get(c) || c === category).map((c) => (
              <Link key={c} href={link({ cat: c, level: difficulty })} className={chip(category === c)}>
                {t.courses.shelves[c]} <span className="opacity-70">· {formatNumber(perShelf.get(c) ?? 0, locale)}</span>
              </Link>
            ))}
          </nav>
          )}
          <nav aria-label={t.courses.allLevels} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {([undefined, "beginner", "intermediate", "advanced"] as const).map((d) => (
              <Link
                key={d ?? "all"}
                href={link({ cat: category, level: d })}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-xs font-semibold transition",
                  difficulty === d ? "bg-foreground text-background" : "bg-card text-foreground/75 shadow-soft hover:text-foreground",
                )}
              >
                {d ? t.courses.difficulty[d] : t.courses.allLevels}
              </Link>
            ))}
          </nav>
        </div>
        {items.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={filtered ? t.courses.noMatch : t.courses.empty} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <CourseCard key={c.id} c={c} locale={locale} heading="h2" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
