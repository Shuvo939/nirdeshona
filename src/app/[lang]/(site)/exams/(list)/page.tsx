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
import { ListFilter, type FilterChip } from "@/components/ui/list-filter";
import { MoreCards } from "@/components/ui/more-cards";
import { PageHero } from "@/components/ui/page-hero";
import { examFacets, examTypes, levelTree, listOpenExams } from "@/lib/content/queries";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getSessionUser } from "@/lib/auth/session";
import { studyOf } from "@/lib/feed/activity";
import { studyTopics } from "@/lib/feed/activity-rules";
import { rankExams, subjectInterest } from "@/lib/feed/picks";
import { examScope, scopeTabs } from "@/lib/exam/browse";
import { examKinds, kindChips, parseKinds } from "@/lib/exam/kinds";
import { practisedSubjects } from "@/lib/exam/stats";
import { myClassNamed } from "@/lib/prefs";
import { needsSubjects } from "@/lib/syllabus/choices";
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
  const chosen = parseKinds(one(sp.kind));
  const q = one(sp.q)?.slice(0, 60);
  const all = one(sp.all) === "1";
  const picking = one(sp.pick) === "1";
  const t = getDict(locale);
  const B = t.exams.browse;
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
  // Class, group and subject: the same rules and the same tabs as /study (lib/exam/browse.ts).
  const at = examScope({ facets, tree, mine, practised, locale, level: levelParam, group: groupParam });
  const { levels, active, activeSub, activeGroup, own, takes, live } = at;
  const totalExams = facets.reduce((s, f) => s + f.n, 0);
  const browsing = !picking && (!!levelParam || !!subjectParam || !!q || !!mode || all);

  // One subject is always open: the one they practise most, else the first (Bangla). A search or the live list looks in all of them.
  const subject = subjectParam && UUID.test(subjectParam) ? subjectParam : q || mode === "live" ? undefined : at.usual;

  const items = browsing
    ? await listOpenExams(locale, {
        levelIds: at.levelIds,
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
      ? [...fitting.filter((i) => i.exam.mode === "live"), ...rankExams(fitting.filter((i) => i.exam.mode !== "live"), { results: study.results, stuck: study.stuck, chosen: study.me?.subjects, interest: subjectInterest(studyTopics(study.results)), taken: new Set(study.taken), locale })]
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
    const merged = { level: (activeSub ?? active)?.slug ?? (all ? undefined : levelParam), group: at.group, subject: subjectParam, mode, kind: one(sp.kind), q, all: all && !active ? "1" : undefined, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/exams${s ? `?${s}` : ""}`);
  };

  const tabs = scopeTabs(at, {
    t,
    n,
    subject,
    asked: !!subjectParam,
    link: (p) => {
      const u = new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => !!e[1]));
      return href(locale, `/exams?${u}`);
    },
    allHref: href(locale, "/exams?all=1"),
    allLabel: B.showAll,
    allValue: t.exams.allExams,
  });

  const { forms, occasions } = kindChips([...kinds.values()], chosen);
  const asChip = (c: (typeof forms)[number] | (typeof occasions)[number]): FilterChip => ({ key: c.kind, href: qs({ kind: c.param }), label: B.kinds[c.kind], count: n(c.n), active: c.on, off: !c.on && c.n === 0 });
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
            {!picking && <ExamAutoPick locale={locale} slugs={tree.filter((l) => at.counts.get(l.id)).map((l) => l.slug)} opening={B.opening} />}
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
                <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-3">
                  {items.map((item) => (
                    <ExamCard key={item.exam.id} item={item} locale={locale} headingLevel="h3" />
                  ))}
                </div>
              </section>
            )}
          </section>
        ) : (
          <ListFilter tabs={tabs} groups={chips} chipsLabel={B.kindRow}>
            {own && mine?.student && needsSubjects(mine) && <AskClass locale={locale} back="/exams" subjects />}

            {shown.length === 0 ? (
              <EmptyArt title={t.section.emptyTitle} text={levelParam || subjectParam || q || activeGroup || mode || any ? t.exams.noMatch : t.exams.empty} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-3">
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
