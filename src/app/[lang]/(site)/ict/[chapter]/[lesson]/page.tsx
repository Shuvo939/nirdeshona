import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BookMarked, Clock, FlaskConical, Hammer, Target, TriangleAlert } from "lucide-react";
import { notFound } from "next/navigation";

import { ReadingSize } from "@/components/content/reading-size";
import { Blocks } from "@/components/ict/blocks";
import { KnowledgeCheck, LessonDone } from "@/components/ict/lesson-client";
import { TutorButton } from "@/components/ict/tutor-panel";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { ALL_LESSONS, byKey, findLesson, lessonKey } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap((lang) => ALL_LESSONS.map((x) => ({ lang, chapter: x.chapter.slug, lesson: x.lesson.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">): Promise<Metadata> {
  const { lang, chapter, lesson } = await params;
  const f = findLesson(chapter, lesson);
  if (!f) return {};
  return { title: `${f.lesson.title} — HSC ICT`, description: f.lesson.objectives.join(" · "), alternates: { canonical: `/${lang}/ict/${f.chapter.slug}/${f.lesson.slug}` } };
}

/** One lesson: objectives, the three-level explanation, labs and runnable code inside it, common mistakes, a task and a knowledge check. */
export default async function LessonPage({ params }: PageProps<"/[lang]/ict/[chapter]/[lesson]">) {
  const { lang, chapter: cs, lesson: ls } = await params;
  if (!isLocale(lang)) notFound();
  const f = findLesson(cs, ls);
  if (!f) notFound();
  const { chapter: c, lesson: l, index, prev, next } = f;
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  const key = lessonKey(c, l);
  const jsonLd = { "@context": "https://schema.org", "@type": "LearningResource", name: l.title, inLanguage: "bn", educationalLevel: "HSC", learningResourceType: "Lesson", timeRequired: `PT${l.minutes}M`, teaches: l.objectives, isPartOf: { "@type": "Course", name: L.name } };
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-4 sm:pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Crumbs items={[{ label: L.title, href: base }, { label: `${L.chapter} ${formatNumber(c.n, lang)}`, href: `${base}/${c.slug}` }, { label: l.title }]} className="max-sm:hidden" />
      <article className="mt-3 flex flex-col gap-6">
        <header>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {L.chapter} {formatNumber(c.n, lang)} · {L.lessons} {formatNumber(index + 1, lang)}/{formatNumber(c.lessons.length, lang)}
            {l.extra && <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 normal-case tracking-normal text-foreground">{L.extra}</span>}
          </p>
          <h1 className="mt-2 font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{l.title}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{l.en}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" /> {L.minutesN.replace("{n}", formatNumber(l.minutes, lang))}
            </span>
            <span>{L.level[l.level]}</span>
            <span className="ml-auto flex items-center gap-2">
              <ReadingSize labels={t.ui.readSize} />
            </span>
          </div>
        </header>

        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Target className="size-4" /> {L.lessonObjectives}
          </h2>
          <ul className="mt-2 flex flex-col gap-1 text-[15px]">
            {l.objectives.map((o) => (
              <li key={o} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground" /> {o}
              </li>
            ))}
          </ul>
          {l.prereq && l.prereq.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
              <BookMarked className="size-4 text-muted-foreground" /> {L.prereq}:
              {l.prereq.map((p) => {
                const r = byKey(p);
                return r ? (
                  <Link key={p} href={`${base}/${r.chapter.slug}/${r.lesson.slug}`} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold hover:bg-muted/70">
                    {r.lesson.title}
                  </Link>
                ) : null;
              })}
            </p>
          )}
        </section>

        <Blocks blocks={l.blocks} locale={lang} L={L} lesson={key} />

        {l.mistakes && l.mistakes.length > 0 && (
          <section className="rounded-3xl border border-danger/25 bg-danger-soft/50 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <TriangleAlert className="size-4" /> {L.mistakes}
            </h2>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[15px]">
              {l.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        )}

        {l.task && (
          <section className="rounded-3xl bg-foreground p-4 text-background sm:p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <Hammer className="size-4" /> {L.task}: {l.task.title}
            </h2>
            <p className="mt-1 text-[15px] leading-relaxed opacity-90">{l.task.md}</p>
            {l.task.lab && (
              <Link href={`${base}/lab/${l.task.lab}`} className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold text-foreground">
                <FlaskConical className="size-4" /> {L.openLab}: {L.labNames[l.task.lab]}
              </Link>
            )}
          </section>
        )}

        <KnowledgeCheck checks={l.checks} lesson={key} L={L} locale={lang} />

        <div className="flex flex-wrap items-center gap-2">
          <LessonDone lesson={key} L={L} />
          <TutorButton label={L.tutorPanel.open} lesson={key} className="bg-muted text-foreground" />
        </div>

        <nav className="grid gap-3 sm:grid-cols-2" aria-label={`${L.prev} / ${L.next}`}>
          {prev ? (
            <Link href={`${base}/${c.slug}/${prev.slug}`} className="group rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <ArrowLeft className="size-3.5" /> {L.prev}
              </span>
              <span className="mt-1 block font-semibold">{prev.title}</span>
            </Link>
          ) : (
            <Link href={`${base}/${c.slug}`} className="rounded-3xl bg-card p-4 shadow-soft">
              <span className="text-xs font-semibold text-muted-foreground">{L.backToChapter}</span>
              <span className="mt-1 block font-semibold">{c.title}</span>
            </Link>
          )}
          {next ? (
            <Link href={`${base}/${c.slug}/${next.slug}`} className="group rounded-3xl bg-card p-4 text-right shadow-soft transition hover:shadow-hover">
              <span className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground">
                {L.next} <ArrowRight className="size-3.5" />
              </span>
              <span className="mt-1 block font-semibold">{next.title}</span>
            </Link>
          ) : (
            <Link href={`${base}/${c.slug}#assessment`} className="rounded-3xl bg-foreground p-4 text-right text-background">
              <span className="text-xs font-semibold opacity-70">{L.assess}</span>
              <span className="mt-1 block font-semibold">{c.title}</span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
