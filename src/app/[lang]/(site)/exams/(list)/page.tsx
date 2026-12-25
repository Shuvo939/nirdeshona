import { Fragment } from "react";
import type { Metadata } from "next";
import { Search, SlidersHorizontal } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { ExamAutoPick, ExamQuickTiles, JoinCodeButton, PickMenu } from "@/components/exam/exam-browse";
import { ExamCard } from "@/components/exam/exam-card";
import { EmptyArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { examFacets, levelTree, listOpenExams } from "@/lib/content/queries";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { GROUP_LEVELS, groupRank, subjectForGroup } from "@/lib/syllabus/groups";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.exams.title, description: t.exams.subtitle, alternates: { canonical: `/${lang}/exams` } };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const UUID = /^[0-9a-f-]{36}$/;

/*
 * /exams has two states.
 * - Nothing chosen: a level chooser built from the facet counts, and the six newest exams under it
 *   (so the page is never empty). Members whose setup names a class are sent to it (src/proxy.ts, or ExamAutoPick the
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

  const [facets, tree] = await Promise.all([examFacets(), levelTree()]);
  const byId = new Map(tree.map((l) => [l.id, l]));
  const nameOf = (l: { nameBn: string; nameEn: string }) => (bn ? l.nameBn : l.nameEn);
  // Exams sit on a class (SSC) or one of its sub-classes (an admission unit): the menu shows the
  // classes, and a second menu beside it the sub-classes of the chosen one.
  const topOf = (id: string) => {
    const l = byId.get(id);
    return l?.parentId && byId.has(l.parentId) ? l.parentId : id;
  };
  const count = new Map<string, number>();
  for (const f of facets) {
    count.set(f.levelId, (count.get(f.levelId) ?? 0) + f.n);
    const top = topOf(f.levelId);
    if (top !== f.levelId) count.set(top, (count.get(top) ?? 0) + f.n);
  }
  const facetLevel = new Map(facets.map((f) => [f.levelId, f]));
  const levelFor = (id: string) => {
    const l = byId.get(id);
    const f = facetLevel.get(id);
    return { id, slug: l?.slug ?? f?.levelSlug ?? id, name: l ? nameOf(l) : f ? (bn ? f.levelBn : f.levelEn) : "", n: count.get(id) ?? 0 };
  };
  const topIds = [...new Set(facets.map((f) => topOf(f.levelId)))];
  const order = new Map(tree.map((l, i) => [l.id, i]));
  const levels = topIds.sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999)).map(levelFor);
  const picked = levelParam ? tree.find((l) => l.slug === levelParam || (UUID.test(levelParam) && l.id === levelParam)) : undefined;
  const active = picked ? levelFor(topOf(picked.id)) : undefined;
  const activeSub = picked && active && picked.id !== active.id ? levelFor(picked.id) : undefined;
  const subs = active ? tree.filter((l) => l.parentId === active.id && count.get(l.id)).map((l) => levelFor(l.id)) : [];
  const scope = active ? (activeSub ? [activeSub.id] : [active.id, ...subs.map((x) => x.id)]) : null;
  const totalExams = facets.reduce((s, f) => s + f.n, 0);
  const browsing = !picking && (!!levelParam || !!subject || !!q || !!mode || all);

  const items = browsing
    ? await listOpenExams(locale, {
        levelIds: scope ?? (levelParam ? ["00000000-0000-0000-0000-000000000000"] : undefined),
        subjectId: subject && UUID.test(subject) ? subject : undefined,
        mode,
        q,
      })
    : await listOpenExams(locale, { newest: true, limit: 6 });

  // Class 9 to HSC and admission: the group narrows subjects (a humanities student doesn't see physics).
  const grouped = !!active && (GROUP_LEVELS.test(active.slug) || active.slug.startsWith("admission"));
  const activeGroup = grouped ? group : undefined;
  const subjects = facets
    .filter((f) => !scope || scope.includes(f.levelId))
    .filter((f) => !activeGroup || subjectForGroup(f.subjectSlug, activeGroup, f.levelSlug))
    .sort((a, b) => groupRank(a.subjectSlug, activeGroup ?? null) - groupRank(b.subjectSlug, activeGroup ?? null));
  const subjectChips = active ? [...new Map(subjects.map((f) => [f.subjectId, { id: f.subjectId, name: bn ? f.subjectBn : f.subjectEn }])).values()] : [];
  const shown = activeGroup ? items.filter((i) => subjectForGroup(i.subjectSlug, activeGroup, active?.slug ?? null)) : items;

  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { level: (activeSub ?? active)?.slug ?? (all ? undefined : levelParam), group: activeGroup, subject, mode, q, all: all && !active ? "1" : undefined, ...o };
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
          <VoiceButton />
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
            {!picking && <ExamAutoPick locale={locale} slugs={tree.filter((l) => count.get(l.id)).map((l) => l.slug)} opening={B.opening} />}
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
            {items.length > 0 && (
              <section aria-labelledby="latest-title" className="mt-4 flex flex-col gap-3">
                <div>
                  <h2 id="latest-title" className="text-lg font-bold">
                    {B.latest}
                  </h2>
                  <p className="text-sm text-muted-foreground">{B.latestText}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {items.map((item) => (
                    <ExamCard key={item.exam.id} item={item} locale={locale} headingLevel="h3" />
                  ))}
                </div>
              </section>
            )}
          </section>
        ) : (
          <>
            {/* One line: level switcher and mode; then one scrolling line of group and subject chips. */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <PickMenu
                  dark
                  icon={<SlidersHorizontal className="size-4 shrink-0" />}
                  label={active?.name ?? t.exams.allExams}
                  items={[
                    ...levels.map((l) => ({ href: href(locale, `/exams?level=${l.slug}`), label: l.name, count: n(l.n), active: active?.id === l.id })),
                    { href: href(locale, "/exams?all=1"), label: B.showAll, active: !active, strong: true },
                  ]}
                />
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
                {active && subs.length > 0 && (
                  <span className="ml-auto flex min-w-0">
                    <PickMenu
                      label={activeSub?.name ?? B.allOf}
                      items={[
                        { href: href(locale, `/exams?level=${active.slug}`), label: B.allOf, count: n(active.n), active: !activeSub },
                        ...subs.map((x) => ({ href: href(locale, `/exams?level=${x.slug}`), label: x.name, count: n(x.n), active: activeSub?.id === x.id })),
                      ]}
                    />
                  </span>
                )}
                {!(active && subs.length > 0) && <span className="ml-auto hidden shrink-0 text-sm text-muted-foreground sm:block">{B.results.replace("{n}", n(shown.length))}</span>}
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
