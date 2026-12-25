import { CourseAd } from "@/components/ict/course-ad";
import type { Metadata } from "next";
import { ArrowRight, ChevronDown, ClipboardList, Code2, FlaskConical, GraduationCap, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { IctDashboard } from "@/components/ict/dashboard";
import { ContinueCard } from "@/components/ict/home-client";
import { ChapterMeter, LessonTick } from "@/components/ict/lesson-client";
import { TutorButton } from "@/components/ict/tutor-panel";
import Link from "@/components/ui/link";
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
      <section className="relative overflow-hidden bg-foreground text-background">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] [background-size:32px_32px]" aria-hidden />
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full border-[40px] border-background/5" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:py-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-background/10 px-3 py-1 text-xs font-bold">
              <GraduationCap className="size-3.5" /> {L.homeEyebrow}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{L.name}</h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed opacity-80">{L.tagline}</p>
            {lang === "en" && <p className="mt-2 text-sm opacity-70">{L.enNote}</p>}
            <dl className="mt-6 grid max-w-xl grid-cols-4 gap-2">
              {(
                [
                  [formatNumber(totals.chapters, lang), L.chapter],
                  [formatNumber(totals.lessons, lang), L.lessons],
                  [formatNumber(LAB_ORDER.length + 5, lang), L.shell.labs],
                  [formatNumber(totals.checks, lang), L.homeQuestions],
                ] as const
              ).map(([n, k]) => (
                <div key={k} className="rounded-2xl bg-background/10 px-2 py-3 text-center">
                  <dt className="sr-only">{k}</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums">{n}</dd>
                  <p className="text-[11px] font-semibold opacity-70">{k}</p>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-3">
            <ContinueCard base={base} first={{ href: `${base}/${first.slug}/${first.lessons[0].slug}`, title: first.lessons[0].title }} locale={lang} labels={{ start: L.start, continue: L.continue, done: L.homeDone, lessons: L.lessons }} />
            <div className="grid grid-cols-2 gap-2">
              <Link href={`${base}/tests`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-background/10 text-sm font-semibold ring-1 ring-background/15 hover:bg-background/15">
                <ClipboardList className="size-4" /> {L.shell.tests}
              </Link>
              <TutorButton label={L.tutor} className="h-11 justify-center bg-background/10 text-background ring-1 ring-background/15 hover:bg-background/15" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-6">
        <IctDashboard L={L} locale={lang} />

        <section>
          <div className="mb-3 flex items-end justify-between gap-2 px-1">
            <h2 className="text-xl font-bold">{L.chapters}</h2>
            <p className="text-sm text-muted-foreground">{L.minutesN.replace("{n}", formatNumber(totals.minutes, lang))}</p>
          </div>
          <div className="flex flex-col gap-3">
            {CHAPTERS.map((c, ci) => (
              <details key={c.n} open={ci === 0} className="group overflow-hidden rounded-3xl bg-card shadow-soft">
                <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-foreground font-display text-xl font-bold text-background">{formatNumber(c.n, lang)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{c.en}</span>
                    <span className="block font-bold leading-snug sm:text-lg">{c.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {L.lessonsN.replace("{n}", formatNumber(c.lessons.length, lang))} · {L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang))}
                      </span>
                      <ChapterMeter keys={c.lessons.map((l) => lessonKey(c, l))} L={L} />
                    </span>
                  </span>
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                </summary>
                <div className="border-t border-border">
                  <p className="px-4 pt-3 text-sm text-muted-foreground sm:px-5">{c.blurb}</p>
                  <ol className="px-2 py-2 sm:px-3">
                    {c.lessons.map((l, li) => (
                      <li key={l.slug}>
                        <Link href={`${base}/${c.slug}/${l.slug}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-muted/60">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold tabular-nums">{formatNumber(li + 1, lang)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold leading-snug">{l.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {L.minutesN.replace("{n}", formatNumber(l.minutes, lang))} · {L.level[l.level]}
                            </span>
                          </span>
                          <LessonTick lesson={lessonKey(c, l)} />
                        </Link>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3 sm:px-5">
                    <Link href={`${base}/${c.slug}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
                      {L.homeChapterPage} <ArrowRight className="size-4" />
                    </Link>
                    <Link href={`${base}/tests`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
                      <ClipboardList className="size-4" /> {L.testsPage.chapterTest}
                    </Link>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(
            [
              [`${base}/lab`, FlaskConical, L.labs, L.labsText],
              [`${base}/code`, Code2, L.playground, L.playgroundText],
              [`${base}/challenges`, Trophy, `${L.challenges} · ${formatNumber(CHALLENGES.length, lang)}`, L.challengesText],
              [`${base}/tests`, ClipboardList, L.testsPage.title, L.testsPage.modelText],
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

        <section className="rounded-3xl bg-muted/60 p-5 text-sm">
          <p className="font-bold">{L.exam}</p>
          <p className="mt-1 text-muted-foreground">{L.examText}</p>
        </section>
      </div>
    </>
  );
}
