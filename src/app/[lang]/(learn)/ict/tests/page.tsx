import { CourseColumns } from "@/components/course-kit/course-right";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { BadgeCheck, CheckCircle2, Repeat2, Sparkles, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { ToolGate } from "@/components/course-kit/tool-gate";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { Segments } from "@/components/course-kit/segments";
import { StartTest } from "@/components/course-kit/start-test";
import { PageHero } from "@/components/ui/page-hero";
import { ictBank, ictPapers, type IctPaper } from "@/lib/ict/bank";
import { CHAPTERS } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import type { IctLabels } from "@/lib/i18n/ict";
import { href } from "@/lib/utils";
import { ICT } from "@/lib/ict/kit";

export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/tests">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: `${L.testsPage.title} — HSC ICT`, description: L.testsPage.text, alternates: { canonical: `/${lang}/ict/tests` } };
}

/** Every way to test yourself in the course: board-style model tests, chapter tests, mistakes and unseen questions. */
export default async function IctTests({ params }: PageProps<"/[lang]/ict/tests">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).ict;
  const T = L.testsPage;
  const [bank, papers] = await Promise.all([ictBank(), ictPapers()]);
  const of = (g: IctPaper["group"]) => papers.filter((p) => p.group === g);
  const boards = bank ? Object.values(bank.chapters).reduce((s, c) => s + c.board, 0) : 0;
  const total = bank ? Object.values(bank.chapters).reduce((s, c) => s + c.questions, 0) : 0;
  const byChapter = (p: IctPaper) => /-chapter-\d+$/.test(p.slug);
  const row = (kind: "model-long" | "mistakes" | "unseen", icon: ReactNode, title: string, text: string) => (
    <AppRow lead={<RowIcon>{icon}</RowIcon>} title={title} sub={text} wrap trail={<StartTest kind={kind} locale={lang} L={T} className="bg-success-soft text-success" />} />
  );
  return (
    <CourseColumns course={ICT} locale={lang}>
      <PageHero compact className="mb-0 max-sm:mt-0 sm:mb-0" title={T.title} text={T.text} crumbs={[{ label: L.title, href: href(lang, "/ict") }, { label: T.title }]} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12">
        <ToolGate course={ICT} tool="tests" locale={lang}>
          <Segments
            label={T.title}
            items={[
              {
                id: "model",
                label: L.app.model,
                panel: (
                  <div className="flex flex-col gap-6">
                    <section>
                      <article className="matte rounded-3xl p-5 text-white max-sm:-mx-4 max-sm:-mt-4 max-sm:rounded-none sm:p-6">
                        <h2 className="font-display text-2xl font-bold">{T.model}</h2>
                        <p className="mt-1 max-w-md text-[15px] opacity-85">{T.modelText}</p>
                        <div className="mt-4 [&>*]:max-sm:w-full">
                          <StartTest kind="model" locale={lang} L={T} dark className="h-12 rounded-2xl px-6 text-[15px] max-sm:w-full" />
                        </div>
                      </article>
                      {total > 0 && <p className="mt-2 text-[13px] text-muted-foreground">{T.questionsN.replace("{n}", formatNumber(total, lang))}</p>}
                    </section>
                    <section>
                      <GroupTitle>{T.smartTitle}</GroupTitle>
                      <AppList>
                        {row("model-long", <Trophy />, T.modelLong, T.modelLongText)}
                        {row("mistakes", <Repeat2 />, T.mistakes, T.mistakesText)}
                        {row("unseen", <Sparkles />, T.unseen, T.unseenText)}
                      </AppList>
                    </section>
                    {of("model").length > 0 && (
                      <section>
                        <GroupTitle>{T.papersTitle}</GroupTitle>
                        <Papers items={of("model")} lang={lang} T={T} />
                      </section>
                    )}
                    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
                      <h2 className="font-bold">{T.rulesTitle}</h2>
                      <ul className="mt-2 flex flex-col gap-2 text-sm">
                        {T.rules.map((r) => (
                          <li key={r} className="flex gap-2">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> {r}
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                ),
              },
              ...(boards >= 3
                ? [
                    {
                      id: "board",
                      label: L.app.board,
                      panel: (
                        <div className="flex flex-col gap-6">
                          <section>
                            <p className="mb-3 max-w-3xl text-sm text-muted-foreground">{T.boardText}</p>
                            <AppList>
                              <AppRow
                                lead={<RowIcon><BadgeCheck className="text-success" /></RowIcon>}
                                title={T.boardMix}
                                sub={`${T.boardMixMeta}, ${T.questionsN.replace("{n}", formatNumber(boards, lang))}`}
                                wrap
                                trail={<StartTest kind="board" locale={lang} L={T} />}
                              />
                            </AppList>
                          </section>
                          <section>
                            <GroupTitle>{L.app.boardPapers}</GroupTitle>
                            <Papers items={of("board").filter((p) => !byChapter(p))} lang={lang} T={T} />
                          </section>
                          <section>
                            <GroupTitle>{L.app.boardByChapter}</GroupTitle>
                            <Papers items={of("board").filter(byChapter)} lang={lang} T={T} />
                          </section>
                        </div>
                      ),
                    },
                  ]
                : []),
              {
                id: "chapter",
                label: L.chapter,
                panel: (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {CHAPTERS.map((c) => {
                const n = bank?.chapters[c.n]?.questions ?? 0;
                return (
                  <article key={c.n} className="flex flex-col rounded-3xl bg-card p-5 shadow-soft">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-foreground font-display text-lg font-bold text-background">{formatNumber(c.n, lang)}</span>
                      <div className="min-w-0">
                        <h3 className="font-semibold leading-snug">{c.title}</h3>
                        <p className="text-xs text-muted-foreground">{T.questionsN.replace("{n}", formatNumber(n, lang))}</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-2 border-t border-border pt-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm">
                          <b>{T.chapterTest}</b>
                          <span className="block text-xs text-muted-foreground">{T.chapterTestMeta}</span>
                        </span>
                        <StartTest kind="chapter" chapter={c.n} locale={lang} L={T} className="h-9 px-3.5" />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm">
                          <b>{T.quick}</b>
                          <span className="block text-xs text-muted-foreground">{T.quickMeta}</span>
                        </span>
                        <StartTest kind="chapter-quick" chapter={c.n} locale={lang} L={T} className="h-9 bg-muted px-3.5 text-foreground" />
                      </div>
                      {(bank?.chapters[c.n]?.board ?? 0) >= 3 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm">
                            <b>{T.chapterBoard}</b>
                            <span className="block text-xs text-muted-foreground">{T.chapterBoardMeta.replace("{n}", formatNumber(bank!.chapters[c.n].board, lang))}</span>
                          </span>
                          <StartTest kind="chapter-board" chapter={c.n} locale={lang} L={T} className="h-9 bg-success-soft px-3.5 text-success" />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
                ),
              },
              ...(of("cq").length > 0
                ? [
                    {
                      id: "cq",
                      label: L.app.cq,
                      panel: (
                        <div className="flex flex-col gap-6">
                          <section>
                            <p className="mb-3 text-sm text-muted-foreground">{T.cqText}</p>
                            <Papers items={of("cq").filter((p) => !byChapter(p))} lang={lang} T={T} />
                          </section>
                          <section>
                            <GroupTitle>{L.app.cqChapter}</GroupTitle>
                            <Papers items={of("cq").filter(byChapter)} lang={lang} T={T} />
                          </section>
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </ToolGate>
      </div>
    </CourseColumns>
  );
}

/** Ready papers as rows; each starts inside the course. */
function Papers({ items, lang, T }: { items: IctPaper[]; lang: Locale; T: IctLabels["testsPage"] }) {
  if (!items.length) return null;
  return (
    <AppList cols>
      {items.map((p) => (
        <AppRow
          key={p.id}
          title={p.title.replace(/^এইচএসসি আইসিটি\s*[—:-]\s*/, "")}
          sub={T.paperMeta.replace("{n}", formatNumber(p.questions, lang)).replace("{m}", formatNumber(p.minutes, lang))}
          wrap
          trail={<StartTest paper={p.id} locale={lang} L={T} className="bg-success-soft text-success" />}
        />
      ))}
    </AppList>
  );
}
