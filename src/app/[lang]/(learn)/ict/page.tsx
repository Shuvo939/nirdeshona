import { IctColumns } from "@/components/course-kit/course-right";
import { CourseAd } from "@/components/course-kit/course-ad";
import type { Metadata } from "next";
import { ClipboardCheck, Code2, FlaskConical, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { GoalCard } from "@/components/course-kit/course-tools";
import { IctDashboard } from "@/components/course-kit/dashboard";
import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ChapterCount, ChapterRing, ContinueCard, HomeShortcuts } from "@/components/course-kit/home-client";
import { LeftCard } from "@/components/course-kit/left";
import { TutorButton } from "@/components/course-kit/tutor-button";
import Link from "@/components/ui/link";
import { CHALLENGES } from "@/lib/ict/challenges";
import { CHAPTERS, lessonKey, totals } from "@/lib/ict/content";
import { LAB_LIST } from "@/lib/ict/labs";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: L.name, description: L.text, alternates: { canonical: `/${lang}/ict`, languages: { bn: "/bn/ict", en: "/en/ict" } } };
}

const LAB_ORDER = ["number", "gates", "circuit", "boolean", "network", "web", "sql", "c", "trace", "flowchart", "python", "subnet"] as const;

/** HSC ICT home: the six chapters, the labs, the playground, challenges, practice and the student's own progress. */
export default async function IctHome({ params }: PageProps<"/[lang]/ict">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  const first = CHAPTERS[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: L.name,
    description: L.text,
    inLanguage: "bn",
    provider: { "@type": "Organization", name: t.brand },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${Math.round(totals.minutes / 60)}H` },
    syllabusSections: CHAPTERS.map((c) => ({ "@type": "Syllabus", name: c.title })),
  };
  return (
    <IctColumns locale={lang} home>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="matte border-border text-white dark:border-b">
        <div className="mx-auto w-full grid max-w-6xl gap-5 px-4 pb-5 pt-5 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-4xl 2xl:text-5xl">{L.name}</h1>
            <p className="mt-3 max-w-xl leading-relaxed opacity-80 max-sm:hidden">{L.tagline}</p>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed opacity-75 sm:mt-3 sm:text-base">
              {L.app.size.replace("{c}", formatNumber(totals.chapters, lang)).replace("{l}", formatNumber(totals.lessons, lang)).replace("{b}", formatNumber(LAB_LIST.length, lang)).replace("{q}", formatNumber(totals.checks, lang))}
            </p>
            {lang === "en" && <p className="mt-2 text-sm opacity-75">{L.enNote}</p>}
          </div>
          <div className="flex flex-col gap-3">
            <ContinueCard base={base} first={{ href: `${base}/${first.slug}/${first.lessons[0].slug}`, title: first.lessons[0].title }} locale={lang} labels={{ start: L.start, continue: L.app.go, next: L.app.startWith, done: L.app.doneOf }} />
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
        <section>
          <GroupTitle note={L.minutesN.replace("{n}", formatNumber(totals.minutes, lang))}>{L.chapters}</GroupTitle>
          <AppList cols>
            {CHAPTERS.map((c) => {
              const keys = c.lessons.map((l) => lessonKey(c, l));
              return (
                <AppRow
                  key={c.n}
                  href={`${base}/${c.slug}`}
                  lead={<ChapterRing n={c.n} keys={keys} locale={lang} />}
                  title={c.title}
                  sub={<ChapterCount keys={keys} locale={lang} plain={`${L.lessonsN.replace("{n}", formatNumber(keys.length, lang))}, ${L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((m, l) => m + l.minutes, 0), lang))}`} label={L.app.doneOf} />}
                />
              );
            })}
          </AppList>
        </section>

        <IctDashboard L={L} locale={lang} />

        {/* On phones these are the bottom bar. */}
        <section className="grid grid-cols-2 gap-3 max-sm:hidden 2xl:grid-cols-4">
          {(
            [
              [`${base}/lab`, FlaskConical, L.labs, L.labsText],
              [`${base}/code`, Code2, L.playground, L.playgroundText],
              [`${base}/challenges`, Trophy, `${L.challenges} · ${formatNumber(CHALLENGES.length, lang)}`, L.challengesText],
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

        <section>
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
            {LAB_ORDER.map((id) => (
              <li key={id}>
                <Link href={`${base}/lab/${id}`} className="flex h-full flex-col rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                  <FlaskConical className="size-5 text-accent" />
                  <span className="mt-2 font-bold leading-snug">{L.labNames[id]}</span>
                  <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{L.labText[id]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-muted/60 p-5 text-sm">
          <p className="font-bold">{L.exam}</p>
          <p className="mt-1 text-muted-foreground">{L.examText}</p>
        </section>
      </div>
    </IctColumns>
  );
}
