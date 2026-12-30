import { CourseColumns } from "@/components/course-kit/course-right";
import { CourseAd } from "@/components/course-kit/course-ad";
import { ClipboardCheck, Code2, FlaskConical, PenLine, Trophy } from "@/components/icons";
import { GoalCard } from "@/components/course-kit/course-tools";
import { IctDashboard } from "@/components/course-kit/dashboard";
import { ContinueCard, HomeShortcuts } from "@/components/course-kit/home-client";
import { UnitList, type UnitRow } from "@/components/course-kit/unit-order";
import { LeftCard } from "@/components/course-kit/left";
import { TutorButton } from "@/components/course-kit/tutor-button";
import Link from "@/components/ui/link";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { lessonKeyIn, totalsOf, writtenUnits, type KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";

/** The units as rows; one not written yet is named, so the whole course is seen, but is not a link. */
export function unitRows(course: KitContent, lang: Locale): UnitRow[] {
  const L = course.labels(lang);
  const n = (x: number) => formatNumber(x, lang);
  return course.units.map((c) => ({
    n: c.n,
    title: c.title,
    href: c.lessons.length ? href(lang, `${course.kit.path}/${c.slug}`) : null,
    keys: c.lessons.map((l) => lessonKeyIn(course.kit, c, l)),
    sub: c.lessons.length ? `${L.lessonsN.replace("{n}", n(c.lessons.length))}, ${L.minutesN.replace("{n}", n(c.lessons.reduce((m, l) => m + l.minutes, 0)))}` : L.soon,
  }));
}

/** A course's home: its units, the labs, the playground, challenges, practice and the student's own progress. */
export function KitHome({ course, lang }: { course: KitContent; lang: Locale }) {
  const t = getDict(lang);
  const L = course.labels(lang);
  const totals = totalsOf(course);
  const Maker = course.maker.icon === "code" ? Code2 : PenLine;
  const base = href(lang, course.kit.path);
  const first = writtenUnits(course)[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: L.name,
    description: L.text,
    inLanguage: "bn",
    provider: { "@type": "Organization", name: t.brand },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${Math.round(totals.minutes / 60)}H` },
    syllabusSections: course.units.map((c) => ({ "@type": "Syllabus", name: c.title })),
  };
  return (
    <CourseColumns course={course} locale={lang} home>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="matte border-border text-white dark:border-b">
        <div className="mx-auto w-full grid max-w-6xl gap-5 px-4 pb-5 pt-5 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-4xl 2xl:text-5xl">{L.name}</h1>
            <p className="mt-3 max-w-xl leading-relaxed opacity-80 max-sm:hidden">{L.tagline}</p>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed opacity-75 sm:mt-3 sm:text-base">
              {L.app.size.replace("{c}", formatNumber(totals.chapters, lang)).replace("{l}", formatNumber(totals.lessons, lang)).replace("{b}", formatNumber(course.labCount, lang)).replace("{q}", formatNumber(totals.checks, lang))}
            </p>
            {lang === "en" && <p className="mt-2 text-sm opacity-75">{L.enNote}</p>}
          </div>
          <div className="flex flex-col gap-3">
            <ContinueCard base={base} first={first ? { href: `${base}/${first.slug}/${first.lessons[0].slug}`, title: first.lessons[0].title } : { href: base, title: L.soon }} locale={lang} labels={{ start: L.start, continue: L.app.go, next: L.app.startWith, done: L.app.doneOf }} />
            <div className="grid grid-cols-2 gap-2 max-sm:hidden">
              <Link href={`${base}/tests`} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-semibold transition hover:bg-white/20">
                <ClipboardCheck className="size-4" /> {L.shell.tests}
              </Link>
              <TutorButton label={L.tutor} className="h-11 justify-center rounded-2xl bg-white/10 text-white hover:bg-white/20" />
            </div>
          </div>
        </div>
      </section>
      <HomeShortcuts T={L.tools} base={base} labels={{ tests: L.shell.tests, tutor: L.tutor, notes: L.app.notes, progress: L.app.progress }} />

      <div className="mx-auto w-full flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-5 sm:pt-8">
        {/* Wide screens have these in the right column. */}
        <div className="contents xl:[&>*]:hidden">
          <GoalCard T={L.tools} locale={lang} />
          <LeftCard T={L.left} locale={lang} />
        </div>
        <UnitList rows={unitRows(course, lang)} title={L.chapters} note={L.minutesN.replace("{n}", formatNumber(totals.minutes, lang))} done={L.app.doneOf} locale={lang} />

        <IctDashboard L={L} locale={lang} />

        {/* On phones these are the bottom bar. */}
        <section className="grid grid-cols-2 gap-3 max-sm:hidden 2xl:grid-cols-4">
          {(
            [
              [`${base}/lab`, FlaskConical, L.labs, L.labsText],
              [`${base}/${course.maker.path}`, Maker, L.playground, L.playgroundText],
              [`${base}/challenges`, Trophy, `${L.challenges} · ${formatNumber(course.challenges.length, lang)}`, L.challengesText],
              [`${base}/tests`, ClipboardCheck, L.testsPage.title, L.testsPage.modelText],
            ] as const
          ).map(([to, I, title, text]) => (
            <Link key={to} href={to} className="group flex flex-col rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
              <span className="grid size-11 place-items-center rounded-2xl bg-foreground text-background transition group-hover:scale-105">
                <I className="size-5" />
              </span>
              <span className="mt-3 block font-bold leading-snug">{title}</span>
              <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">{text}</span>
            </Link>
          ))}
        </section>

        <CourseAd slot="course-home" />

        {course.homeLabs.length > 0 && <section>
          <div className="mb-3 flex items-end justify-between gap-2 px-1">
            <div>
              <h2 className="text-xl font-bold">{L.labs}</h2>
              <p className="text-sm text-muted-foreground">{L.labsText}</p>
            </div>
            <Link href={`${base}/lab`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold underline">
              {L.allLabs}
            </Link>
          </div>
          <ul className="nd-rail sm:grid sm:grid-cols-3 sm:gap-3 2xl:grid-cols-4">
            {course.homeLabs.map((id) => (
              <li key={id}>
                <Link href={`${base}/lab/${id}`} className="flex h-full flex-col rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                  <FlaskConical className="size-5 text-accent" />
                  <span className="mt-2 font-bold leading-snug">{L.labNames[id]}</span>
                  <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{L.labText[id]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>}

        <section className="rounded-3xl bg-muted/60 p-5 text-sm">
          <p className="font-bold">{L.exam}</p>
          <p className="mt-1 text-muted-foreground">{L.examText}</p>
        </section>
      </div>
    </CourseColumns>
  );
}
