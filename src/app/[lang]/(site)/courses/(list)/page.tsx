import type { Metadata } from "next";
import { Search } from "@/components/icons";
import { notFound } from "next/navigation";

import { moreCourseCards } from "@/app/actions/course-list";
import { AskClass, ForYouHead } from "@/components/account/for-you-head";
import { CourseCard } from "@/components/course/course-card";
import { CourseList } from "@/components/dashboard/parts";
import { EmptyArt } from "@/components/illustrations/art";
import { ListFilter, type FilterChip, type FilterTab } from "@/components/ui/list-filter";
import { MoreCards } from "@/components/ui/more-cards";
import { PageHero } from "@/components/ui/page-hero";
import { VoiceButton } from "@/components/ui/voice-button";
import { getSessionUser } from "@/lib/auth/session";
import { levelTree } from "@/lib/content/queries";
import { COURSE_CATEGORIES, listCourses, myCourses, type CourseCard as Course } from "@/lib/courses";
import { courseFacets, DIFFICULTIES, filterCourses, NO_CLASS, parsePick, type Pick } from "@/lib/courses/filter";
import { courseForMe } from "@/lib/courses/for-me";
import { learned } from "@/lib/feed/learn";
import { subjectInterest } from "@/lib/feed/picks";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myClassNamed } from "@/lib/prefs";
import { needsSubjects } from "@/lib/syllabus/choices";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/courses">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.courses.title, description: t.courses.subtitle, alternates: { canonical: `/${lang}/courses` } };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const FIRST = 12;

/*
 * /courses: the same filter card as /exams (class, group, subject; under it free / pro and the level), then the courses.
 * Nothing chosen: "continue", the member's class, the rest. A choice or a search: one list. Twelve cards, the rest on scroll.
 */
export default async function CoursesPage({ params, searchParams }: PageProps<"/[lang]/courses">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const q = one(sp.q)?.slice(0, 60);
  const pick = parsePick((k) => one(sp[k])?.slice(0, 60));
  const t = getDict(locale);
  const B = t.exams.browse;
  const n = (v: number) => formatNumber(v, locale);
  const filtered = !!q || Object.values(pick).some(Boolean);
  const user = await getSessionUser();
  const [found, tree, enrolled, mine, interest] = await Promise.all([
    listCourses(locale, { q }, 300),
    levelTree(),
    user ? myCourses(user.id).catch(() => []) : [],
    user && !filtered ? myClassNamed(user.id).catch(() => null) : null,
    user ? learned(user.id).then((l) => subjectInterest(l.profile.topics)).catch(() => ({})) : {},
  ]);
  const items = filterCourses(found, pick);
  // A member's own order: courses they are in the middle of, then their class's, then the rest, the subjects they read about first in each.
  const likes = interest as Record<string, number>;
  const liked = (c: Course) => likes[(c.subjectSlug ?? "").replace(/\d+$/, "")] ?? 0;
  const going = filtered ? [] : enrolled.filter((c) => !c.completedAt && c.total > 0).slice(0, 4);
  const finished = new Set(enrolled.filter((c) => c.completedAt).map((c) => c.id));
  const open = items.filter((c) => !going.some((g) => g.id === c.id)).sort((a, b) => liked(b) - liked(a));
  // Their class's section is short; more of the same class lead the next one.
  const fits = mine ? open.filter((c) => !finished.has(c.id) && courseForMe(c, mine)) : [];
  const forMe = fits.slice(0, 6);
  const rest = [...fits.slice(6), ...open.filter((c) => !fits.includes(c))];
  const shown = rest.slice(0, FIRST - forMe.length);
  const later = rest.slice(shown.length).map((c) => c.id);

  const link = (o: Partial<Record<keyof Pick, string | undefined>>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...pick, q, ...o })) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/courses${s ? `?${s}` : ""}`);
  };
  const facets = courseFacets(found, pick);
  const order = new Map(tree.map((l, i) => [l.slug, i]));
  const nameOfClass = (slug: string) => {
    if (slug === NO_CLASS) return t.courses.forAll;
    const l = found.find((c) => c.levelSlug === slug);
    return (locale === "bn" ? l?.levelBn : l?.levelEn) ?? slug;
  };
  const nameOfSubject = (slug: string) => {
    const s = found.find((c) => c.subjectSlug === slug);
    return (locale === "bn" ? s?.subjectBn : s?.subjectEn) ?? slug;
  };
  const tabs: FilterTab[] = [];
  if (facets.classes.size)
    tabs.push({
      key: "class",
      label: B.classTab,
      value: pick.class ? nameOfClass(pick.class) : t.exams.all,
      options: [
        { href: link({ class: undefined, group: undefined, subject: undefined, access: undefined, level: undefined }), label: t.exams.all, active: !pick.class },
        ...[...facets.classes]
          .sort(([a], [b]) => (order.get(a) ?? 999) - (order.get(b) ?? 999))
          .map(([slug, k]) => ({ href: link({ class: slug, group: undefined, subject: undefined, access: undefined, level: undefined }), label: nameOfClass(slug), count: n(k), active: pick.class === slug })),
      ],
    });
  if (facets.groups.length)
    tabs.push({
      key: "group",
      label: B.group,
      value: pick.group ? t.onboarding.groups[pick.group] : B.allGroups,
      options: [
        { href: link({ group: undefined, subject: undefined }), label: B.allGroups, active: !pick.group },
        ...facets.groups.map((g) => ({ href: link({ group: g.group, subject: undefined }), label: t.onboarding.groups[g.group], count: n(g.n), active: pick.group === g.group })),
      ],
    });
  if (facets.subjects.size)
    tabs.push({
      key: "subject",
      label: B.subjectTab,
      value: pick.subject ? nameOfSubject(pick.subject) : B.allSubjects,
      options: [{ href: link({ subject: undefined }), label: B.allSubjects, active: !pick.subject }, ...[...facets.subjects].map(([slug, k]) => ({ href: link({ subject: slug }), label: nameOfSubject(slug), count: n(k), active: pick.subject === slug }))],
    });

  const sorts: FilterChip[][] = [
    [
      ...COURSE_CATEGORIES.filter((c) => c === pick.cat).map((c) => ({ key: "cat", href: link({ cat: undefined }), label: t.courses.shelves[c], active: true })),
      ...(["free", "pro"] as const).filter((a) => facets.access.has(a)).map((a) => ({ key: a, href: link({ access: pick.access === a ? undefined : a }), label: a === "free" ? t.courses.freeShort : t.courses.pro, count: n(facets.access.get(a)!), active: pick.access === a })),
    ],
    DIFFICULTIES.filter((d) => facets.levels.has(d)).map((d) => ({ key: d, href: link({ level: pick.level === d ? undefined : d }), label: t.courses.difficulty[d], count: n(facets.levels.get(d)!), active: pick.level === d })),
  ];
  const any = !!pick.access || !!pick.level || !!pick.cat;
  const chips = sorts.some((g) => g.length) ? [[{ key: "all", href: link({ access: undefined, level: undefined, cat: undefined }), label: t.exams.all, active: !any }, ...sorts[0]], sorts[1]] : [];

  const grid = (list: Course[], heading: "h2" | "h3", last = false) => (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-3">
      {list.map((c) => (
        <CourseCard key={c.id} c={c} locale={locale} heading={heading} done={finished.has(c.id)} />
      ))}
      {last && <MoreCards key={later.join()} load={moreCourseCards} locale={locale} ids={later} label={t.courses.more} failed={B.moreFailed} />}
    </div>
  );

  return (
    <>
      <PageHero
        compact
        title={t.courses.title}
        titleAfter={<span className="ml-2 inline-block translate-y-[-0.2em] rounded-full bg-card px-2.5 py-0.5 align-middle text-xs font-semibold text-foreground/70 shadow-soft">{n(found.length)}</span>}
      >
        <form action={href(locale, "/courses")} method="get" role="search" className="mt-3 flex h-11 max-w-xl items-center gap-2 rounded-full bg-card pl-4 pr-1 shadow-soft transition focus-within:ring-2 focus-within:ring-foreground/15">
          {pick.class && <input type="hidden" name="class" value={pick.class} />}
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} placeholder={t.courses.search} aria-label={t.courses.search} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          <VoiceButton />
          <button className="h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">{B.search}</button>
        </form>
      </PageHero>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <ListFilter tabs={tabs} groups={chips} chipsLabel={t.courses.kindRow}>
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
              {shown.length > 0 &&
                (going.length > 0 || forMe.length > 0 ? (
                  <section>
                    <h2 className="mb-3 text-lg font-bold sm:text-xl">{t.forYou.more}</h2>
                    {grid(shown, "h3", true)}
                  </section>
                ) : (
                  grid(shown, "h2", true)
                ))}
            </>
          )}
        </ListFilter>
      </div>
    </>
  );
}
