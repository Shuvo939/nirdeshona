import type { Metadata } from "next";
import { BadgeCheck, CheckCircle2, ClipboardList, PenLine, Repeat2, Sparkles, Timer, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { ToolGate } from "@/components/ict/pro-gate";
import { StartTest } from "@/components/ict/start-test";
import { PageHero } from "@/components/ui/page-hero";
import { ictBank, ictPapers, type IctPaper } from "@/lib/ict/bank";
import { CHAPTERS } from "@/lib/ict/content";
import { formatNumber, isLocale, LOCALES, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import type { IctLabels } from "@/lib/i18n/ict";
import { href } from "@/lib/utils";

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
  return (
    <>
      <PageHero compact title={T.title} text={T.text} crumbs={[{ label: L.title, href: href(lang, "/ict") }, { label: T.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12">
        <ToolGate tool="tests" locale={lang}>
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <Trophy className="size-5" /> {T.modelTitle}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <article className="relative overflow-hidden rounded-3xl bg-foreground p-6 text-background">
                <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border-[28px] border-background/5" aria-hidden />
                <p className="inline-flex items-center gap-1.5 rounded-full bg-background/15 px-2.5 py-1 text-xs font-bold">
                  <Timer className="size-3.5" /> ২৫ · ২৫′
                </p>
                <h3 className="mt-3 font-display text-2xl font-bold">{T.model}</h3>
                <p className="mt-1 max-w-sm text-[15px] opacity-85">{T.modelText}</p>
                <div className="mt-5">
                  <StartTest kind="model" locale={lang} L={T} dark />
                </div>
              </article>
              <article className="rounded-3xl bg-card p-6 shadow-soft">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-bold">
                  <Timer className="size-3.5" /> ৫০ · ৫০′
                </p>
                <h3 className="mt-3 font-display text-2xl font-bold">{T.modelLong}</h3>
                <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">{T.modelLongText}</p>
                <div className="mt-5">
                  <StartTest kind="model-long" locale={lang} L={T} />
                </div>
              </article>
            </div>
            {total > 0 && <p className="mt-2 text-xs text-muted-foreground">{T.questionsN.replace("{n}", formatNumber(total, lang))}</p>}
          </section>

          {boards >= 3 && (
            <section>
              <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
                <BadgeCheck className="size-5 text-success" /> {T.boardTitle}
              </h2>
              <p className="mb-3 max-w-3xl text-sm text-muted-foreground">{T.boardText}</p>
              <article className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-success-soft p-5">
                <span>
                  <b>{T.boardMix}</b>
                  <span className="block text-sm text-muted-foreground">
                    {T.boardMixMeta} · {T.questionsN.replace("{n}", formatNumber(boards, lang))}
                  </span>
                </span>
                <StartTest kind="board" locale={lang} L={T} />
              </article>
              <Papers items={of("board")} lang={lang} T={T} />
            </section>
          )}

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <ClipboardList className="size-5" /> {T.chapterTitle}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
          </section>

          {of("cq").length > 0 && (
            <section>
              <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
                <PenLine className="size-5" /> {T.cqTitle}
              </h2>
              <p className="mb-3 text-sm text-muted-foreground">{T.cqText}</p>
              <Papers items={of("cq")} lang={lang} T={T} />
            </section>
          )}

          <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
            <article className="rounded-3xl bg-card p-5 shadow-soft">
              <Repeat2 className="size-6" />
              <h3 className="mt-2 font-semibold">{T.mistakes}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{T.mistakesText}</p>
              <div className="mt-4">
                <StartTest kind="mistakes" locale={lang} L={T} />
              </div>
            </article>
            <article className="rounded-3xl bg-card p-5 shadow-soft">
              <Sparkles className="size-6" />
              <h3 className="mt-2 font-semibold">{T.unseen}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{T.unseenText}</p>
              <div className="mt-4">
                <StartTest kind="unseen" locale={lang} L={T} />
              </div>
            </article>
            <article className="rounded-3xl bg-muted/60 p-5">
              <h3 className="font-semibold">{T.rulesTitle}</h3>
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {T.rules.map((r) => (
                  <li key={r} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> {r}
                  </li>
                ))}
              </ul>
            </article>
          </section>

          {of("model").length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">{T.papersTitle}</h2>
              <Papers items={of("model")} lang={lang} T={T} />
            </section>
          )}
        </ToolGate>
      </div>
    </>
  );
}

/** Ready papers, two or three to a row; each starts inside the course. */
function Papers({ items, lang, T }: { items: IctPaper[]; lang: Locale; T: IctLabels["testsPage"] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <article key={p.id} className="flex items-center justify-between gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <span className="min-w-0">
            <b className="block text-[15px] leading-snug">{p.title.replace(/^এইচএসসি আইসিটি\s*[—:-]\s*/, "")}</b>
            <span className="text-xs text-muted-foreground">{T.paperMeta.replace("{n}", formatNumber(p.questions, lang)).replace("{m}", formatNumber(p.minutes, lang))}</span>
          </span>
          <StartTest paper={p.id} locale={lang} L={T} className="h-9 shrink-0 px-3.5" />
        </article>
      ))}
    </div>
  );
}
