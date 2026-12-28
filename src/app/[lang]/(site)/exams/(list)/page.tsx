import { Fragment } from "react";
import type { Metadata } from "next";
import { Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { moreExamCards } from "@/app/actions/exam-list";
import { AdSlot } from "@/components/ads/ad-slot";
import { AskClass } from "@/components/account/for-you-head";
import { ExamAutoPick, ExamQuickTiles, JoinCodeButton } from "@/components/exam/exam-browse";
import { ExamCard } from "@/components/exam/exam-card";
import { EmptyArt } from "@/components/illustrations/art";
import { ListFilter, type FilterChip, type FilterTab } from "@/components/ui/list-filter";
import { MoreCards } from "@/components/ui/more-cards";
import { PageHero } from "@/components/ui/page-hero";
import { examFacets, examTypes, levelTree, listOpenExams } from "@/lib/content/queries";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getSessionUser } from "@/lib/auth/session";
import { studyOf } from "@/lib/feed/activity";
import { studyTopics } from "@/lib/feed/activity-rules";
import { rankExams, subjectInterest } from "@/lib/feed/picks";
import { examKinds, kindChips, parseKinds } from "@/lib/exam/kinds";
import { practisedSubjects } from "@/lib/exam/stats";
import { myClassNamed } from "@/lib/prefs";
import { needsSubjects, subjectOrder, takesSubject } from "@/lib/syllabus/choices";
import { GROUP_LEVELS, groupRank } from "@/lib/syllabus/groups";
import { href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.exams.title, description: t.exams.subtitle, alternates: { canonical: `/${lang}/exams` } };
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const FIRST = 12;
const UUID = /^[0-9a-f-]{36}$/;

/*
 * /exams has two states.
 * - Nothing chosen: a level chooser built from the facet counts, and the six newest exams under it
 *   (so the page is never empty). Members whose setup names a class are sent to it (src/proxy.ts, or ExamAutoPick the
 *   first time), so most people never see this state.
 * - A level, search, mode or ?all=1: the filtered list. Class, group and subject are tabs of one card, the sorts of
 *   paper (`kind=board,creative`, lib/exam/kinds.ts) a row under it; `mode=live` lists the live exams of every subject.
 * `level` takes a slug (what the chooser links to) or a level id (older links).
 */
export default async function ExamsPage({ params, searchParams }: PageProps<"/[lang]/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const subjectParam = one(sp.subject);
  const mode = one(sp.mode) === "live" || one(sp.mode) === "practice" ? (one(sp.mode) as "live" | "practice") : undefined;
  const groupParam = one(sp.group);
  const group = groupParam === "science" || groupParam === "commerce" || groupParam === "humanities" ? groupParam : undefined;
  const chosen = parseKinds(one(sp.kind));
  const q = one(sp.q)?.slice(0, 60);
  const all = one(sp.all) === "1";
  const picking = one(sp.pick) === "1";
  const t = getDict(locale);
  const B = t.exams.browse;
  const bn = locale === "bn";
  const n = (v: number) => formatNumber(v, locale);

  const user = await getSessionUser();
  const [facets, tree, mine, practised, study] = await Promise.all([
    examFacets(),
    levelTree(),
    user ? myClassNamed(user.id).catch(() => null) : null,
    user ? practisedSubjects(user.id).catch(() => [] as string[]) : ([] as string[]),
    user ? studyOf(user.id).catch(() => null) : null,
  ]);
  // Nothing chosen in the address: a member starts in their own class, on any device (the proxy only knows it from a cookie).
  const untouched = !subjectParam && !q && !mode && !all && !picking;
  const ownLevel = untouched && facets.length ? tree.find((l) => l.slug === mine?.level && facets.some((f) => f.levelId === l.id || tree.find((x) => x.id === f.levelId)?.parentId === l.id))?.slug : undefined;
  const levelParam = one(sp.level) ?? ownLevel;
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
  const browsing = !picking && (!!levelParam || !!subjectParam || !!q || !!mode || all);

  // Class 9 to HSC and admission: the group narrows subjects (a humanities student doesn't see physics). A member's
  // own group is chosen from the start, like their class; "all" shows every group.
  const grouped = !!active && (GROUP_LEVELS.test(active.slug) || active.slug.startsWith("admission"));
  const activeGroup = grouped ? (group ?? (groupParam === "all" ? undefined : ((mine?.group as typeof group) ?? undefined))) : undefined;
  // In their own class and group, only the subjects they take (economics but not civics).
  const own = !!mine && !!active && mine.level === active.slug && mine.group === (activeGroup ?? null);
  const studies = { level: active?.slug ?? null, group: activeGroup ?? null, subjects: own ? mine.subjects : [] };
  const takes = (slug: string | null, levelSlug?: string | null) => takesSubject(slug, studies, levelSlug ?? active?.slug ?? null);
  const often = (id: string) => (practised.includes(id) ? practised.indexOf(id) : 999);
  const subjects = facets
    .filter((f) => !scope || scope.includes(f.levelId))
    .filter((f) => takes(f.subjectSlug, f.levelSlug))
    .sort((a, b) => subjectOrder(a.subjectSlug) - subjectOrder(b.subjectSlug) || groupRank(a.subjectSlug, activeGroup ?? null) - groupRank(b.subjectSlug, activeGroup ?? null));
  const subjectChips = active ? [...new Map(subjects.map((f) => [f.subjectId, { id: f.subjectId, name: bn ? f.subjectBn : f.subjectEn }])).values()] : [];
  // One subject is always open: the one they practise most, else the first (Bangla). A search or the live list looks in all of them.
  const usual = [...subjectChips].sort((a, b) => often(a.id) - often(b.id))[0]?.id;
  const subject = subjectParam && UUID.test(subjectParam) ? subjectParam : q || mode === "live" ? undefined : usual;

  const items = browsing
    ? await listOpenExams(locale, {
        levelIds: scope ?? (levelParam ? ["00000000-0000-0000-0000-000000000000"] : undefined),
        subjectId: subject,
        mode,
        q,
        limit: 400,
      })
    : await listOpenExams(locale, { newest: true, limit: 6 });
  const fitting = active && !subject ? items.filter((i) => takes(i.subjectSlug)) : items;
  // A member's own order (lib/feed/picks.ts): live ones stay on top, then what they haven't taken and where they are weak.
  // A search and a visitor keep the usual order.
  const ordered =
    study && browsing && !q
      ? [...fitting.filter((i) => i.exam.mode === "live"), ...rankExams(fitting.filter((i) => i.exam.mode !== "live"), { results: study.results, chosen: study.me?.subjects, interest: subjectInterest(studyTopics(study.results)), taken: new Set(study.taken), locale })]
      : fitting;

  // The sorts of paper in this list (board, creative …), read from the exams themselves.
  const types = browsing ? await examTypes(ordered.map((i) => i.exam.id)) : new Map<string, string[]>();
  const kinds = new Map(ordered.map((i) => [i.exam.id, examKinds({ title: i.exam.title, slug: i.exam.slug, types: types.get(i.exam.id) ?? [], pattern: !!i.exam.patternId })]));
  const shown = ordered.filter((i) => [chosen.form, chosen.occasion].every((k) => !k || kinds.get(i.exam.id)!.includes(k)));

  // The first cards come with the page; the rest are fetched a few at a time as the reader scrolls.
  const first = shown.slice(0, FIRST);
  const rest = shown.slice(FIRST).map((i) => i.exam.id);

  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { level: (activeSub ?? active)?.slug ?? (all ? undefined : levelParam), group: activeGroup ?? (grouped && groupParam === "all" ? "all" : undefined), subject: subjectParam, mode, kind: one(sp.kind), q, all: all && !active ? "1" : undefined, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/exams${s ? `?${s}` : ""}`);
  };

  const levelHref = (slug: string) => href(locale, `/exams?level=${slug}`);
  const tabs: FilterTab[] = [
    {
      key: "class",
      label: B.classTab,
      value: activeSub?.name ?? active?.name ?? t.exams.allExams,
      options: levels.map((l) => ({ href: levelHref(l.slug), label: l.name, count: n(l.n), active: active?.id === l.id })),
      more:
        active && subs.length > 0
          ? { label: active.name, options: [{ href: levelHref(active.slug), label: B.allOf, active: !activeSub }, ...subs.map((x) => ({ href: levelHref(x.slug), label: x.name, count: n(x.n), active: activeSub?.id === x.id }))] }
          : undefined,
      all: { href: href(locale, "/exams?all=1"), label: B.showAll, active: !active },
    },
  ];
  if (grouped)
    tabs.push({
      key: "group",
      label: B.group,
      value: activeGroup ? t.onboarding.groups[activeGroup] : B.allGroups,
      options: [
        ...(["science", "commerce", "humanities"] as const).map((g) => ({ href: qs({ group: g, subject: undefined, kind: undefined }), label: t.onboarding.groups[g], active: activeGroup === g })),
        { href: qs({ group: "all", subject: undefined, kind: undefined }), label: B.allGroups, active: !activeGroup },
      ],
    });
  if (subjectChips.length > 1 || (subjectParam && subjectChips.length > 0))
    tabs.push({
      key: "subject",
      label: B.subjectTab,
      value: subjectChips.find((x) => x.id === subject)?.name ?? B.allSubjects,
      options: subjectChips.map((x) => ({ href: qs({ subject: x.id, q: undefined, mode: undefined, kind: undefined }), label: x.name, count: n(subjects.reduce((sum, f) => sum + (f.subjectId === x.id ? f.n : 0), 0)), active: subject === x.id })),
    });

  const { forms, occasions } = kindChips([...kinds.values()], chosen);
  const asChip = (c: (typeof forms)[number] | (typeof occasions)[number]): FilterChip => ({ key: c.kind, href: qs({ kind: c.param }), label: B.kinds[c.kind], count: n(c.n), active: c.on, off: !c.on && c.n === 0 });
  const live = subjects.reduce((sum, f) => sum + f.live, 0);
  const sorts: FilterChip[][] = [
    forms.map(asChip),
    [
      ...occasions.map(asChip),
      ...(live > 0 || mode === "live" ? [{ key: "live", href: qs({ mode: mode === "live" ? undefined : "live", subject: undefined, kind: undefined }), label: t.exams.modes.live, count: n(live), active: mode === "live", live: true }] : []),
    ],
  ];
  const any = !!chosen.form || !!chosen.occasion || mode === "live";
  const chips = sorts.some((g) => g.length) ? [[{ key: "all", href: qs({ kind: undefined, mode: undefined }), label: t.exams.all, active: !any }, ...sorts[0]], sorts[1]] : [];

  const J = t.exams.comp.join;
  return (
    <>
      <PageHero
        compact
        title={t.exams.title}
        titleAfter={<span className="ml-2 inline-block translate-y-[-0.2em] rounded-full bg-card px-2.5 py-0.5 align-middle text-xs font-semibold text-foreground/70 shadow-soft">{n(totalExams)}</span>}
        actions={<JoinCodeButton locale={locale} labels={{ code: B.code, title: J.title, text: J.text, button: J.button, field: t.exams.comp.code, hint: t.exams.comp.codeHint }} />}
      >
        <form action={href(locale, "/exams")} method="get" role="search" className="mt-3 flex h-11 max-w-xl items-center gap-2 rounded-full bg-card pl-4 pr-1 shadow-soft transition focus-within:ring-2 focus-within:ring-foreground/15">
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
          <ListFilter tabs={tabs} groups={chips} chipsLabel={B.kindRow}>
            {own && mine.student && needsSubjects(mine) && <AskClass locale={locale} back="/exams" subjects />}

            {shown.length === 0 ? (
              <EmptyArt title={t.section.emptyTitle} text={levelParam || subjectParam || q || activeGroup || mode || any ? t.exams.noMatch : t.exams.empty} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {first.map((item, i) => (
                  <Fragment key={item.exam.id}>
                    <ExamCard item={item} locale={locale} headingLevel="h2" />
                    {i === Math.min(first.length, 6) - 1 && <AdSlot slot="list-inline" className="col-span-full" />}
                  </Fragment>
                ))}
                <MoreCards load={moreExamCards} key={rest.join()} locale={locale} ids={rest} label={B.more} failed={B.moreFailed} />
              </div>
            )}
          </ListFilter>
        )}
      </div>
    </>
  );
}
