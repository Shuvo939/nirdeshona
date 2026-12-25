import { CourseAd } from "@/components/ict/course-ad";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, ClipboardList, Code2, FlaskConical, GraduationCap, Layers, Timer, Trophy } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { IctDashboard } from "@/components/ict/dashboard";
import { ChapterMeter } from "@/components/ict/lesson-client";
import { TutorButton } from "@/components/ict/tutor-panel";
import Link from "@/components/ui/link";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { CHALLENGES } from "@/lib/ict/challenges";
import { CHAPTERS, lessonKey, totals } from "@/lib/ict/content";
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
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero
        title={L.name}
        text={L.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title }]}
        aside={
          <IconArt>
            <GraduationCap className="size-[38%]" />
          </IconArt>
        }
      >
        {lang === "en" && <p className="mt-2 text-sm text-muted-foreground">{L.enNote}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`${base}/${first.slug}/${first.lessons[0].slug}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            {L.start} <ArrowRight className="size-4" />
          </Link>
          <Link href={`${base}/lab`} className="inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold">
            <FlaskConical className="size-4" /> {L.labs}
          </Link>
          <TutorButton label={L.tutor} className="h-11 bg-muted text-foreground" />
        </div>
        <HeroStats
          items={[
            { icon: <Layers className="size-4" />, label: `${formatNumber(totals.chapters, lang)} ${L.chapter}` },
            { icon: <BookOpen className="size-4" />, label: L.lessonsN.replace("{n}", formatNumber(totals.lessons, lang)) },
            { icon: <FlaskConical className="size-4" />, label: `${formatNumber(LAB_ORDER.length + 5, lang)} ${L.labs}` },
            { icon: <Timer className="size-4" />, label: L.minutesN.replace("{n}", formatNumber(totals.minutes, lang)) },
          ]}
        />
      </PageHero>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-2">
        <IctDashboard L={L} locale={lang} />

        <section>
          <h2 className="mb-3 px-1 text-lg font-bold">{L.chapters}</h2>
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {CHAPTERS.map((c) => (
              <li key={c.n}>
                <Link href={`${base}/${c.slug}`} className="group flex h-full flex-col rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
                  <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
                    <span className="grid size-7 place-items-center rounded-full bg-foreground text-sm text-background">{formatNumber(c.n, lang)}</span>
                    {L.chapter} {formatNumber(c.n, lang)} · {c.en}
                  </span>
                  <span className="mt-3 block text-lg font-bold leading-snug">{c.title}</span>
                  <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">{c.blurb}</span>
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-muted-foreground">
                    <span>
                      {L.lessonsN.replace("{n}", formatNumber(c.lessons.length, lang))} · {L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang))}
                    </span>
                    <ChapterMeter keys={c.lessons.map((l) => lessonKey(c, l))} L={L} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <CourseAd slot="course-home" />

        <section>
          <div className="mb-3 flex items-end justify-between gap-2 px-1">
            <div>
              <h2 className="text-lg font-bold">{L.labs}</h2>
              <p className="text-sm text-muted-foreground">{L.labsText}</p>
            </div>
            <Link href={`${base}/lab`} className="shrink-0 text-sm font-semibold underline">
              {L.allLabs}
            </Link>
          </div>
          <ul className="nd-rail sm:grid sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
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

        <section className="grid gap-3 md:grid-cols-3">
          {(
            [
              [`${base}/code`, Code2, L.playground, L.playgroundText],
              [`${base}/challenges`, Trophy, `${L.challenges} (${formatNumber(CHALLENGES.length, lang)})`, L.challengesText],
              [href(lang, "/exams/practice"), ClipboardList, L.practice, L.practiceText],
            ] as const
          ).map(([to, I, title, text]) => (
            <Link key={to} href={to} className="flex items-start gap-3 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">
                <I className="size-5" />
              </span>
              <span>
                <span className="block font-bold">{title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
              </span>
            </Link>
          ))}
        </section>

        <section className="rounded-3xl bg-muted/60 p-5 text-sm">
          <p className="font-bold">{L.exam}</p>
          <p className="mt-1 text-muted-foreground">{L.examText}</p>
        </section>
      </div>
    </>
  );
}
