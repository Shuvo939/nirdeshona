import type { Metadata } from "next";
import { CqDeck, ShortQa } from "@/components/ict/question-bank";
import { ArrowLeft, ArrowRight, CircleCheck, FlaskConical, Target } from "@/components/icons";
import { notFound } from "next/navigation";

import { LessonBar } from "@/components/ict/lesson-bar";
import { LessonTick } from "@/components/ict/lesson-client";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/ict/app-list";
import { ChapterGo } from "@/components/ict/home-client";
import { Segments } from "@/components/ict/segments";
import { ChapterTests } from "@/components/ict/chapter-tests";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { checkKey, CHECK_SLUG, pickChecks } from "@/lib/ict/chapter-check";
import { chapterBySlug, CHAPTERS, lessonKey } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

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
  const lessons = c.lessons.map((l) => ({ key: lessonKey(c, l), href: `${base}/${c.slug}/${l.slug}`, title: l.title }));
  const minutes = L.minutesN.replace("{n}", formatNumber(c.lessons.reduce((s, l) => s + l.minutes, 0), lang));
  // The course is one line: the previous chapter's check, this page, its first lesson.
  const before = CHAPTERS.find((x) => x.n === c.n - 1);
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
                    <AppRow
                      href={`${base}/${c.slug}/${CHECK_SLUG}`}
                      lead={<span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background"><CircleCheck className="size-5" /></span>}
                      title={L.chapterCheck.title.replace("{n}", formatNumber(c.n, lang))}
                      sub={L.chapterCheck.wholeText.replace("{n}", formatNumber(pickChecks(c.lessons).length, lang))}
                      trail={<LessonTick lesson={checkKey(c.n)} />}
                    />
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
              panel: (
                <div className="flex flex-col gap-6">
                  <AppList>
                    <AppRow href={`${base}/${c.slug}/${CHECK_SLUG}`} lead={<RowIcon><CircleCheck /></RowIcon>} title={L.chapterCheck.whole} sub={L.chapterCheck.wholeText.replace("{n}", formatNumber(pickChecks(c.lessons).length, lang))} trail={<LessonTick lesson={checkKey(c.n)} />} />
                  </AppList>
                  <section>
                    <GroupTitle>{L.chapterCheck.timed}</GroupTitle>
                    <ChapterTests chapter={c.n} locale={lang} L={L} />
                  </section>
                </div>
              ),
            },
          ]}
        />
        {/* From chapter to chapter. */}
        <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label={L.chapters}>
          {[CHAPTERS.find((x) => x.n === c.n - 1), CHAPTERS.find((x) => x.n === c.n + 1)].map((x, i) =>
            x ? (
              <Link key={x.n} href={`${base}/${x.slug}`} className={cn("flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft transition hover:shadow-hover active:scale-[0.99]", i === 1 && "flex-row-reverse text-right sm:col-start-2")}>
                {i === 0 ? <ArrowLeft className="size-5 shrink-0 text-muted-foreground" /> : <ArrowRight className="size-5 shrink-0 text-muted-foreground" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-muted-foreground">
                    {L.chapter} {formatNumber(x.n, lang)}
                  </span>
                  <span className="block truncate text-[15px] font-semibold">{x.title}</span>
                </span>
              </Link>
            ) : null,
          )}
        </nav>
        <LessonBar
          phoneOnly
          prev={before ? `${base}/${before.slug}/${CHECK_SLUG}` : base}
          next={lessons[0].href}
          labels={{ prev: before ? L.chapterCheck.title.replace("{n}", formatNumber(before.n, lang)) : L.shell.home, next: lessons[0].title, prevShort: before ? L.prevShort : L.shell.homeShort, nextShort: L.nextShort, tutor: L.tutor, contents: L.shell.contents, more: L.shell.more, qa: L.shell.qa, search: L.tools.search }}
        />
      </div>
    </>
  );
}
