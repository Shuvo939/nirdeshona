import { Fragment } from "react";
import type { Metadata } from "next";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { ExamAutoPick, ExamQuickTiles, JoinCodeButton } from "@/components/exam/exam-browse";
import { ExamCard } from "@/components/exam/exam-card";
import { EmptyArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { examFacets, listOpenExams } from "@/lib/content/queries";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { GROUP_LEVELS, groupRank, subjectForGroup } from "@/lib/syllabus/groups";
import { cn, href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.exams.title, description: t.exams.subtitle, alternates: { canonical: `/${lang}/exams` } };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const UUID = /^[0-9a-f-]{36}$/;

/*
 * /exams has two states.
 * - Nothing chosen: a level chooser built from the facet counts only — the exam list itself is not
 *   queried. Members whose setup names a class are sent to it (src/proxy.ts, or ExamAutoPick the
 *   first time), so most people never see this state.
 * - A level, search, mode or ?all=1: the filtered list.
 * `level` takes a slug (what the chooser links to) or a level id (older links).
 */
export default async function ExamsPage({ params, searchParams }: PageProps<"/[lang]/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const levelParam = one(sp.level);
  const subject = one(sp.subject);
  const mode = one(sp.mode) === "live" || one(sp.mode) === "practice" ? (one(sp.mode) as "live" | "practice") : undefined;
  const groupParam = one(sp.group);
  const group = groupParam === "science" || groupParam === "commerce" || groupParam === "humanities" ? groupParam : undefined;
  const q = one(sp.q)?.slice(0, 60);
  const all = one(sp.all) === "1";
  const picking = one(sp.pick) === "1";
  const t = getDict(locale);
  const B = t.exams.browse;
  const bn = locale === "bn";
  const n = (v: number) => formatNumber(v, locale);

  const facets = await examFacets();
  const levels = [...new Map(facets.map((f) => [f.levelId, { id: f.levelId, slug: f.levelSlug, name: bn ? f.levelBn : f.levelEn, n: 0 }])).values()];
  for (const f of facets) levels.find((l) => l.id === f.levelId)!.n += f.n;
  const active = levelParam ? levels.find((l) => l.slug === levelParam || (UUID.test(levelParam) && l.id === levelParam)) : undefined;
  const totalExams = levels.reduce((s, l) => s + l.n, 0);
  const browsing = !picking && (!!levelParam || !!subject || !!q || !!mode || all);

  const items = browsing
    ? await listOpenExams(locale, {
        levelId: active?.id ?? (levelParam && !active ? "00000000-0000-0000-0000-000000000000" : undefined),
        subjectId: subject && UUID.test(subject) ? subject : undefined,
        mode,
        q,
      })
    : [];

  // Class 9 to HSC and admission: the group narrows subjects (a humanities student doesn't see physics).
  const grouped = !!active && (GROUP_LEVELS.test(active.slug) || active.slug.startsWith("admission"));
  const activeGroup = grouped ? group : undefined;
  const subjects = facets
    .filter((f) => !active || f.levelId === active.id)
    .filter((f) => !activeGroup || subjectForGroup(f.subjectSlug, activeGroup, f.levelSlug))
    .sort((a, b) => groupRank(a.subjectSlug, activeGroup ?? null) - groupRank(b.subjectSlug, activeGroup ?? null));
  const subjectChips = active ? [...new Map(subjects.map((f) => [f.subjectId, { id: f.subjectId, name: bn ? f.subjectBn : f.subjectEn }])).values()] : [];
  const shown = activeGroup ? items.filter((i) => subjectForGroup(i.subjectSlug, activeGroup, active?.slug ?? null)) : items;

  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { level: active?.slug ?? (all ? undefined : levelParam), group: activeGroup, subject, mode, q, all: all && !active ? "1" : undefined, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/exams${s ? `?${s}` : ""}`);
  };
  const chip = (on: boolean) =>
    cn("inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium transition", on ? "bg-primary text-primary-foreground" : "bg-card shadow-soft hover:bg-muted");

  const J = t.exams.comp.join;
  return (
    <>
      <PageHero
        compact
        title={t.exams.title}
        titleAfter={<span className="ml-2 inline-block translate-y-[-0.2em] rounded-full bg-card px-2.5 py-0.5 align-middle text-xs font-semibold text-muted-foreground shadow-soft">{n(totalExams)}</span>}
        actions={<JoinCodeButton locale={locale} labels={{ code: B.code, title: J.title, text: J.text, button: J.button, field: t.exams.comp.code, hint: t.exams.comp.codeHint }} />}
      >
        <form action={href(locale, "/exams")} method="get" role="search" className="mt-3 flex h-11 max-w-xl items-center gap-2 rounded-full bg-card pl-4 pr-1 shadow-soft">
          {active && <input type="hidden" name="level" value={active.slug} />}
          {activeGroup && <input type="hidden" name="group" value={activeGroup} />}
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} placeholder={t.exams.searchExams} aria-label={t.exams.searchExams} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          <button className="h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">{B.search}</button>
        </form>
      </PageHero>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4">
        <ExamQuickTiles
          locale={locale}
          labels={{ quiz: B.quiz, quizText: B.quizText, saved: B.saved, savedText: B.savedText, progress: B.progress, progressText: B.progressText, accuracy: t.exams.accuracy, streak: t.exams.streak }}
        />

        {!browsing ? (
          <section aria-labelledby="pick-title" className="flex flex-col gap-3">
            {!picking && <ExamAutoPick locale={locale} slugs={levels.map((l) => l.slug)} opening={B.opening} />}
            <div>
              <h2 id="pick-title" className="text-lg font-bold">
                {B.pickTitle}
              </h2>
              <p className="text-sm text-muted-foreground">{B.pickText}</p>
            </div>
            {levels.length === 0 ? (
              <EmptyArt title={t.section.emptyTitle} text={t.exams.empty} />
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {levels.map((l) => (
                  <li key={l.id}>
                    <Link href={href(locale, `/exams?level=${l.slug}`)} className="flex h-full items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3.5 shadow-soft transition hover:shadow-md">
                      <span className="min-w-0 font-semibold leading-snug">{l.name}</span>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{n(l.n)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <Link href={href(locale, "/exams?all=1")} className="font-semibold hover:underline">
                {B.showAll} →
              </Link>
              <span className="member-only text-muted-foreground">
                {B.setupHint}{" "}
                <Link href={`/${locale}/welcome?edit&next=${encodeURIComponent(`/${locale}/exams`)}`} className="font-semibold text-foreground hover:underline">
                  {B.setup}
                </Link>
              </span>
            </div>
          </section>
        ) : (
          <>
            {/* One line: level switcher and mode; then one scrolling line of group and subject chips. */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <details className="group relative">
                  <summary className="flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-full bg-foreground pl-4 pr-3 text-sm font-semibold text-background [&::-webkit-details-marker]:hidden">
                    <SlidersHorizontal className="size-4" />
                    <span className="max-w-[9rem] truncate">{active?.name ?? t.exams.allExams}</span>
                    <ChevronDown className="size-4 transition group-open:rotate-180" />
                  </summary>
                  <div className="absolute left-0 top-full z-30 mt-2 flex max-h-[60dvh] w-64 flex-col overflow-y-auto rounded-2xl bg-card p-1.5 shadow-float ring-1 ring-border">
                    {levels.map((l) => (
                      <Link
                        key={l.id}
                        href={href(locale, `/exams?level=${l.slug}`)}
                        className={cn("flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted", active?.id === l.id && "bg-muted font-semibold")}
                      >
                        <span className="truncate">{l.name}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{n(l.n)}</span>
                      </Link>
                    ))}
                    <Link href={href(locale, "/exams?all=1")} className={cn("mt-1 rounded-xl border-t border-border px-3 py-2.5 text-sm font-semibold hover:bg-muted", !active && "bg-muted")}>
                      {B.showAll}
                    </Link>
                  </div>
                </details>
                <nav aria-label={t.exams.filterMode} className="flex min-w-0 rounded-full bg-muted p-1">
                  {([undefined, "practice", "live"] as const).map((m) => (
                    <Link
                      key={m ?? "all"}
                      href={qs({ mode: m })}
                      aria-current={mode === m ? "page" : undefined}
                      className={cn("rounded-full px-3 py-1.5 text-xs font-semibold transition", mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}
                    >
                      {m ? t.exams.modes[m] : t.exams.all}
                    </Link>
                  ))}
                </nav>
                <span className="ml-auto hidden shrink-0 text-sm text-muted-foreground sm:block">{B.results.replace("{n}", n(shown.length))}</span>
              </div>

              {(grouped || subjectChips.length > 1) && (
                <nav aria-label={t.exams.filterSubject} className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5">
                  {grouped &&
                    (["science", "commerce", "humanities"] as const).map((g) => (
                      <Link key={g} href={qs({ group: activeGroup === g ? undefined : g, subject: undefined })} className={chip(activeGroup === g)}>
                        {t.onboarding.groups[g]}
                      </Link>
                    ))}
                  {grouped && subjectChips.length > 1 && <span aria-hidden className="h-5 w-px shrink-0 bg-border" />}
                  {subjectChips.length > 1 && (
                    <>
                      <Link href={qs({ subject: undefined })} className={chip(!subject)}>
                        {t.exams.all}
                      </Link>
                      {subjectChips.map((s) => (
                        <Link key={s.id} href={qs({ subject: s.id })} className={chip(subject === s.id)}>
                          {s.name}
                        </Link>
                      ))}
                    </>
                  )}
                </nav>
              )}
            </div>

            {shown.length === 0 ? (
              <EmptyArt title={t.section.emptyTitle} text={levelParam || subject || q || activeGroup || mode ? t.exams.noMatch : t.exams.empty} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {shown.map((item, i) => (
                  <Fragment key={item.exam.id}>
                    <ExamCard item={item} locale={locale} headingLevel="h2" />
                    {i === Math.min(shown.length, 6) - 1 && <AdSlot slot="list-inline" className="col-span-full" />}
                  </Fragment>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
