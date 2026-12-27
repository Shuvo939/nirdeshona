import type { Metadata } from "next";
import { BookOpen, GraduationCap, Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AskClass, ForYouHead } from "@/components/account/for-you-head";
import { CourseCard } from "@/components/course/course-card";
import { CourseList } from "@/components/dashboard/parts";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { COURSE_CATEGORIES, listCourses, myCourses, type CourseCard as Course } from "@/lib/courses";
import { courseForMe } from "@/lib/courses/for-me";
import { learned } from "@/lib/feed/learn";
import { subjectInterest } from "@/lib/feed/picks";
import { myClassNamed } from "@/lib/prefs";
import { needsSubjects } from "@/lib/syllabus/choices";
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
  const user = await getSessionUser();
  const [items, all, enrolled, mine, interest] = await Promise.all([
    listCourses(locale, { difficulty, q, category }),
    filtered ? listCourses(locale) : Promise.resolve(null),
    user ? myCourses(user.id).catch(() => []) : [],
    user && !filtered ? myClassNamed(user.id).catch(() => null) : null,
    user && !filtered ? learned(user.id).then((l) => subjectInterest(l.profile.topics)).catch(() => ({})) : {},
  ]);
  // A member's own order: courses they are in the middle of, then their class's, then the rest, the subjects they read about first in each.
  const likes = interest as Record<string, number>;
  const liked = (c: Course) => likes[(c.subjectSlug ?? "").replace(/\d+$/, "")] ?? 0;
  const going = filtered ? [] : enrolled.filter((c) => !c.completedAt && c.total > 0).slice(0, 4);
  const finished = new Set(enrolled.filter((c) => c.completedAt).map((c) => c.id));
  const open = items.filter((c) => !going.some((g) => g.id === c.id)).sort((a, b) => liked(b) - liked(a));
  const forMe = mine ? open.filter((c) => !finished.has(c.id) && courseForMe(c, mine)) : [];
  const rest = open.filter((c) => !forMe.includes(c));
  const levels = (["beginner", "intermediate", "advanced"] as const).filter((d) => d === difficulty || (all ?? items).some((c) => c.difficulty === d));
  const grid = (list: Course[], heading: "h2" | "h3") => (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {list.map((c) => (
        <CourseCard key={c.id} c={c} locale={locale} heading={heading} done={finished.has(c.id)} />
      ))}
    </div>
  );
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
            { icon: <BookOpen className="size-4" />, label: `${formatNumber(lessons, locale)} ${t.courses.lessons}` },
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
          {levels.length > 1 && (
          <nav aria-label={t.courses.allLevels} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {[undefined, ...levels].map((d) => (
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
          )}
        </div>
        {items.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={filtered ? t.courses.noMatch : t.courses.empty} />
        ) : (
          <>
            {going.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-bold sm:text-xl">{t.forYou.continue}</h2>
                <CourseList items={going} locale={locale} labels={t.courses} />
              </section>
            )}
            {forMe.length > 0 && mine && (
              <section>
                <ForYouHead locale={locale} mine={mine} back="/courses" className="mb-3" />
                {grid(forMe, "h3")}
              </section>
            )}
            {user && !filtered && (!mine || (mine.student && needsSubjects(mine))) && <AskClass locale={locale} back="/courses" subjects={!!mine} />}
            {rest.length > 0 &&
              (going.length > 0 || forMe.length > 0 ? (
                <section>
                  <h2 className="mb-3 text-lg font-bold sm:text-xl">{t.forYou.more}</h2>
                  {grid(rest, "h3")}
                </section>
              ) : (
                grid(rest, "h2")
              ))}
          </>
        )}
      </div>
    </>
  );
}
