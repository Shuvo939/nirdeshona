import type { Metadata } from "next";
import { ArrowRight, BookOpen, ClipboardList, FlaskConical, Target, Timer } from "@/components/icons";
import { notFound } from "next/navigation";

import { KnowledgeCheck, LessonTick } from "@/components/ict/lesson-client";
import { TutorButton } from "@/components/ict/tutor-panel";
import Link from "@/components/ui/link";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { ictBank } from "@/lib/ict/bank";
import { chapterBySlug, CHAPTERS, lessonKey } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const revalidate = 3600;
export const generateStaticParams = () => LOCALES.flatMap((lang) => CHAPTERS.map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = chapterBySlug(chapter);
  if (!c) return {};
  return { title: `${c.title} — HSC ICT অধ্যায় ${c.n}`, description: c.blurb, alternates: { canonical: `/${lang}/ict/${c.slug}` } };
}

/** One chapter: introduction, objectives, its lessons in order, labs, MCQ practice, CQ practice and an assessment. */
export default async function ChapterPage({ params }: PageProps<"/[lang]/ict/[chapter]">) {
  const { lang, chapter: slug } = await params;
  if (!isLocale(lang)) notFound();
  const c = chapterBySlug(slug);
  if (!c) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  const bank = await ictBank();
  const bankChapter = bank?.chapters[c.n];
  const allChecks = c.lessons.flatMap((l) => l.checks);
  return (
    <>
      <PageHero
        title={c.title}
        text={c.intro}
        eyebrow={
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {L.chapter} {formatNumber(c.n, lang)} · {c.en}
          </span>
        }
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: base }, { label: `${L.chapter} ${formatNumber(c.n, lang)}` }]}
      >
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`${base}/${c.slug}/${c.lessons[0].slug}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            {L.start} <ArrowRight className="size-4" />
          </Link>
          <TutorButton label={L.tutor} className="h-11 bg-muted text-foreground" />
        </div>
        <HeroStats
          items={[
            { icon: <BookOpen className="size-4" />, label: L.lessonsN.replace("{n}", formatNumber(c.lessons.length, lang)) },
            { icon: <Timer className="size-4" />, label: L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang)) },
            { icon: <FlaskConical className="size-4" />, label: `${formatNumber(c.labs.length, lang)} ${L.labs}` },
          ]}
        />
      </PageHero>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-12 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-bold">
              <Target className="size-4" /> {L.objectives}
            </h2>
            <ul className="mt-2 grid gap-1.5 text-[15px] sm:grid-cols-2">
              {c.objectives.map((o) => (
                <li key={o} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground" /> {o}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-3 px-1 text-lg font-bold">{L.lessons}</h2>
            <ol className="flex flex-col gap-2">
              {c.lessons.map((l, i) => (
                <li key={l.slug}>
                  <Link href={`${base}/${c.slug}/${l.slug}`} className="group flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted font-bold">{formatNumber(i + 1, lang)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{l.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {l.en} · {L.minutesN.replace("{n}", formatNumber(l.minutes, lang))} · {L.level[l.level]}
                        {l.extra && ` · ${L.extra}`}
                      </span>
                    </span>
                    <LessonTick lesson={lessonKey(c, l)} />
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          {c.cq && c.cq.length > 0 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft">
              <h2 className="font-bold">{L.cq}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{L.cqText}</p>
              {c.cq.map((q, i) => (
                <div key={i} className="mt-4 rounded-2xl bg-muted/50 p-4">
                  <p className="text-[15px] leading-relaxed">
                    <b>উদ্দীপক {formatNumber(i + 1, lang)}:</b> {q.stem}
                  </p>
                  <ol className="mt-2 flex flex-col gap-1 text-[15px]">
                    {q.parts.map((p, k) => (
                      <li key={k}>
                        <span className="font-semibold">{L.cqParts[k]}</span> — {p}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          )}

          <section id="assessment">
            <h2 className="mb-1 px-1 text-lg font-bold">{L.assess}</h2>
            <p className="mb-3 px-1 text-sm text-muted-foreground">{L.assessText}</p>
            <KnowledgeCheck checks={allChecks} L={L} locale={lang} />
          </section>
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-card p-4 shadow-soft">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
              <FlaskConical className="size-4" /> {L.labs}
            </h2>
            <ul className="flex flex-col">
              {c.labs.map((id) => (
                <li key={id}>
                  <Link href={`${base}/lab/${id}`} className="flex items-center gap-2 rounded-xl px-1 py-1.5 text-sm font-medium hover:bg-muted">
                    <span className="min-w-0 flex-1">{L.labNames[id]}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-3xl bg-card p-4 shadow-soft">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <ClipboardList className="size-4" /> {L.practice}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{L.practiceText}</p>
            <Link href={bank && bankChapter ? `${href(lang, "/exams/practice")}?subject=${bank.subjectId}&chapter=${bankChapter.id}` : href(lang, "/exams/practice")} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {L.practiceBtn}
              {bankChapter && bankChapter.questions > 0 && ` (${formatNumber(bankChapter.questions, lang)})`}
            </Link>
            <Link href={`${href(lang, "/exams")}?q=ICT`} className="mt-2 block text-center text-xs font-semibold underline">
              {L.modelTests}
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
