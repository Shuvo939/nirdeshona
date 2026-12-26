import type { Metadata } from "next";
import { CqDeck, ShortQa } from "@/components/ict/question-bank";
import { FlaskConical, Target } from "@/components/icons";
import { notFound } from "next/navigation";

import { KnowledgeCheck, LessonTick } from "@/components/ict/lesson-client";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/ict/app-list";
import { ChapterGo } from "@/components/ict/home-client";
import { Segments } from "@/components/ict/segments";
import { StartTest } from "@/components/ict/start-test";
import { PageHero } from "@/components/ui/page-hero";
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
  const lessons = c.lessons.map((l) => ({ key: lessonKey(c, l), href: `${base}/${c.slug}/${l.slug}`, title: l.title }));
  const minutes = L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang));
  return (
    <>
      <PageHero
        className="max-sm:mb-0 max-sm:mt-0 max-sm:border-b-0 sm:mb-0"
        compact
        title={c.title}
        text={c.intro}
        eyebrow={
          <span className="text-sm font-semibold text-muted-foreground">
            {L.chapter} {formatNumber(c.n, lang)}, {L.lessonsN.replace("{n}", formatNumber(c.lessons.length, lang))}, {minutes}
          </span>
        }
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: base }, { label: `${L.chapter} ${formatNumber(c.n, lang)}` }]}
      >
        <ChapterGo lessons={lessons} locale={lang} labels={{ start: L.start, continue: L.app.go, again: L.app.again, done: L.app.doneOf }} />
      </PageHero>

      <div className="mx-auto max-w-6xl px-4 pb-12">
        <Segments
          label={L.app.parts}
          items={[
            {
              id: "lessons",
              label: L.lessons,
              panel: (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
                  <AppList ordered>
                    {c.lessons.map((l, i) => (
                      <AppRow
                        key={l.slug}
                        href={lessons[i].href}
                        lead={<span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold tabular-nums">{formatNumber(i + 1, lang)}</span>}
                        title={l.title}
                        sub={`${L.minutesN.replace("{n}", formatNumber(l.minutes, lang))}, ${L.level[l.level]}${l.extra ? `, ${L.extra}` : ""}`}
                        trail={<LessonTick lesson={lessons[i].key} />}
                      />
                    ))}
                  </AppList>
                  <aside className="flex flex-col gap-6">
                    <section>
                      <GroupTitle>{L.labs}</GroupTitle>
                      <AppList>
                        {c.labs.map((id) => (
                          <AppRow key={id} href={`${base}/lab/${id}`} lead={<RowIcon><FlaskConical /></RowIcon>} title={L.labNames[id]} />
                        ))}
                      </AppList>
                    </section>
                    <section className="rounded-3xl bg-card p-4 shadow-soft">
                      <h2 className="flex items-center gap-2 font-bold">
                        <Target className="size-5" /> {L.objectives}
                      </h2>
                      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[15px]">
                        {c.objectives.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                    </section>
                  </aside>
                </div>
              ),
            },
            ...(c.cq?.length ? [{ id: "cq", label: L.app.cq, panel: <CqDeck items={c.cq} L={L} locale={lang} /> }] : []),
            ...(c.short?.length ? [{ id: "short", label: L.app.short, panel: <ShortQa items={c.short} L={L} locale={lang} /> }] : []),
            {
              id: "assessment",
              label: L.app.test,
              // Every question of the chapter: they are on the lesson pages too, so this part is built when opened.
              lazy: true,
              panel: (
                <div className="flex flex-col gap-6">
                  {/* Tests start and finish inside the course. */}
                  <section>
                    <GroupTitle>{L.practice}</GroupTitle>
                    <AppList>
                      <AppRow title={L.testsPage.chapterTest} sub={L.testsPage.chapterTestMeta} trail={<StartTest kind="chapter" chapter={c.n} locale={lang} L={L.testsPage} />} />
                      <AppRow title={L.testsPage.quick} sub={L.testsPage.quickMeta} trail={<StartTest kind="chapter-quick" chapter={c.n} locale={lang} L={L.testsPage} className="bg-muted text-foreground" />} />
                      {/* Only once checked board questions exist; the quiz needs at least three. */}
                      {bankChapter && bankChapter.board >= 3 && (
                        <AppRow title={L.testsPage.chapterBoard} sub={L.testsPage.chapterBoardMeta.replace("{n}", formatNumber(bankChapter.board, lang))} trail={<StartTest kind="chapter-board" chapter={c.n} locale={lang} L={L.testsPage} className="bg-success-soft text-success" />} />
                      )}
                      <AppRow href={`${base}/tests`} title={L.modelTests} />
                    </AppList>
                  </section>
                  <section>
                    <GroupTitle>{L.assess}</GroupTitle>
                    <p className="-mt-1 mb-3 text-sm text-muted-foreground">{L.assessText}</p>
                    <KnowledgeCheck checks={allChecks} L={L} locale={lang} />
                  </section>
                </div>
              ),
            },
          ]}
        />
      </div>
    </>
  );
}
