import { IctColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArrowRight, BookOpen, ClipboardList, FileText } from "@/components/icons";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { ChapterTests } from "@/components/course-kit/chapter-tests";
import { LessonBar } from "@/components/course-kit/lesson-bar";
import { KnowledgeCheck } from "@/components/course-kit/lesson-client";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { checkKey, pickChecks } from "@/lib/ict/chapter-check";
import { chapterBySlug, CHAPTERS } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const revalidate = 3600;
export const generateStaticParams = () => LOCALES.flatMap((lang) => CHAPTERS.map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/[chapter]/test">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = chapterBySlug(chapter);
  if (!c || !isLocale(lang)) return {};
  const T = getDict(lang).ict.chapterCheck;
  return { title: `${T.title.replace("{n}", formatNumber(c.n, lang))}: ${c.title} — HSC ICT`, description: T.text, alternates: { canonical: `/${lang}/ict/${c.slug}/test` } };
}

/** A chapter's last step: questions from every lesson, timed tests, and the way on to the next chapter. */
export default async function ChapterCheckPage({ params }: PageProps<"/[lang]/ict/[chapter]/test">) {
  const { lang, chapter: slug } = await params;
  if (!isLocale(lang)) notFound();
  const c = chapterBySlug(slug);
  if (!c) notFound();
  const L = getDict(lang).ict;
  const T = L.chapterCheck;
  const base = href(lang, "/ict");
  const num = (n: number) => formatNumber(n, lang);
  const next = CHAPTERS.find((x) => x.n === c.n + 1) ?? null;
  const nextHref = next ? `${base}/${next.slug}/${next.lessons[0].slug}` : `${base}/tests`;
  const nextLabel = next ? T.startNext.replace("{n}", num(next.n)) : T.lastGo;
  return (
    <IctColumns locale={lang}>
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 sm:pb-16 sm:pt-6 lg:px-6">
      <Crumbs items={[{ label: L.title, href: base }, { label: `${L.chapter} ${num(c.n)}`, href: `${base}/${c.slug}` }, { label: L.assessShort }]} className="max-sm:hidden" />
      <div className="mt-3 flex flex-col gap-6">
        <header>
          <p className="text-sm font-semibold text-muted-foreground">{c.title}</p>
          <h1 className="mt-1 font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{T.title.replace("{n}", num(c.n))}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{T.text}</p>
        </header>

        <KnowledgeCheck checks={pickChecks(c.lessons)} lesson={checkKey(c.n)} L={L} locale={lang} />

        <section>
          <GroupTitle>{T.timed}</GroupTitle>
          <ChapterTests chapter={c.n} locale={lang} L={L} />
        </section>

        <section>
          <GroupTitle>{T.written}</GroupTitle>
          <AppList>
            {!!c.cq?.length && <AppRow href={`${base}/${c.slug}#cq`} lead={<RowIcon><FileText /></RowIcon>} title={L.bank.cqTitle} />}
            {!!c.short?.length && <AppRow href={`${base}/${c.slug}#short`} lead={<RowIcon><ClipboardList /></RowIcon>} title={L.bank.shortTitle} />}
            <AppRow href={`${base}/${c.slug}`} lead={<RowIcon><BookOpen /></RowIcon>} title={`${L.homeChapterPage}: ${L.chapter} ${num(c.n)}`} />
          </AppList>
        </section>

        <section className="rounded-3xl bg-foreground p-5 text-background sm:p-6">
          <p className="text-sm font-semibold opacity-75">{next ? T.nextTitle.replace("{n}", num(next.n)) : T.lastTitle}</p>
          <p className="mt-1 text-xl font-bold leading-snug">{next ? next.title : T.lastText}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={nextHref} className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-go px-5 text-[15px] font-semibold text-white transition hover:opacity-90 active:scale-95">
              {nextLabel} <ArrowRight className="size-4" />
            </Link>
            {next && (
              <Link href={`${base}/${next.slug}`} className="inline-flex min-h-11 items-center rounded-2xl bg-background/15 px-5 text-[15px] font-semibold transition hover:bg-background/25 active:scale-95">
                {L.homeChapterPage}
              </Link>
            )}
          </div>
        </section>

        <LessonBar
          prev={`${base}/${c.slug}/${c.lessons[c.lessons.length - 1].slug}`}
          next={nextHref}
          labels={{ prev: L.prev, next: nextLabel, prevShort: L.prevShort, nextShort: next ? L.nextShort : L.app.test, tutor: L.tutor, contents: L.shell.contents, more: L.shell.more, qa: L.shell.qa, search: L.tools.search }}
        />
      </div>
    </div>
    </IctColumns>
  );
}
