import { Fragment } from "react";
import type { Metadata } from "next";
import { ClipboardCheck, KeyRound, Search, Shuffle, Sparkles } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { ExamCard } from "@/components/exam/exam-card";
import { ForMeChip } from "@/components/exam/for-me-chip";
import { PracticeCard } from "@/components/exam/practice-card";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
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

export default async function ExamsPage({ params, searchParams }: PageProps<"/[lang]/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const sp = await searchParams;
  const level = one(sp.level);
  const subject = one(sp.subject);
  const mode = one(sp.mode);
  const groupParam = one(sp.group);
  const group = groupParam === "science" || groupParam === "commerce" || groupParam === "humanities" ? groupParam : undefined;
  const q = one(sp.q)?.slice(0, 60);
  const t = getDict(locale);
  const bn = locale === "bn";

  // Nothing here depends on the viewer (their practice card loads in the browser), so the edge
  // can keep this page for everyone — see SHARED_EDGE in cf-worker-entry.mjs.
  const [items, facets] = await Promise.all([
    listOpenExams(locale, {
      levelId: level && UUID.test(level) ? level : undefined,
      subjectId: subject && UUID.test(subject) ? subject : undefined,
      mode: mode === "live" || mode === "practice" ? mode : undefined,
      q,
    }),
    examFacets(),
  ]);

  const levels = [...new Map(facets.map((f) => [f.levelId, { id: f.levelId, slug: f.levelSlug, name: bn ? f.levelBn : f.levelEn, n: 0 }])).values()];
  for (const f of facets) levels.find((l) => l.id === f.levelId)!.n += f.n;
  const levelSlug = levels.find((l) => l.id === level)?.slug ?? null;
  // Class 9 to HSC and admission: the group narrows subjects (a humanities student doesn't see physics).
  const grouped = !!levelSlug && (GROUP_LEVELS.test(levelSlug) || levelSlug.startsWith("admission"));
  const activeGroup = grouped ? group : undefined;
  const subjects = facets
    .filter((f) => !level || f.levelId === level)
    .filter((f) => !activeGroup || subjectForGroup(f.subjectSlug, activeGroup, f.levelSlug))
    .sort((a, b) => groupRank(a.subjectSlug, activeGroup ?? null) - groupRank(b.subjectSlug, activeGroup ?? null));
  const subjectChips = [...new Map(subjects.map((f) => [f.subjectId, { id: f.subjectId, name: bn ? f.subjectBn : f.subjectEn }])).values()];
  const totalExams = levels.reduce((s, l) => s + l.n, 0);
  const shown = activeGroup ? items.filter((i) => subjectForGroup(i.subjectSlug, activeGroup, levelSlug)) : items;
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { level, group: activeGroup, subject, mode, q, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/exams${s ? `?${s}` : ""}`);
  };
  const chip = (active: boolean) =>
    cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:text-primary");

  return (
    <>
      <PageHero
        title={t.exams.title}
        text={t.exams.subtitle}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.exams.title }]}
        aside={
          <IconArt>
            <ClipboardCheck className="size-[38%]" />
          </IconArt>
        }
      >
        <HeroStats items={[{ icon: <ClipboardCheck className="size-4" />, label: `${formatNumber(totalExams, locale)} ${t.exams.title}` }]} />
        <form action={href(locale, "/exams")} method="get" className="mt-5 flex max-w-xl items-center gap-2 search-field p-1.5 pl-4">
          {level && <input type="hidden" name="level" value={level} />}
          {subject && <input type="hidden" name="subject" value={subject} />}
          <Search className="size-4 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.exams.searchExams} aria-label={t.exams.searchExams} className="h-10 min-w-0 flex-1 bg-transparent outline-none" />
          <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.ui.search}</button>
        </form>
        <Link href={href(locale, "/exams/join")} className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold hover:underline">
          <KeyRound className="size-4" /> {t.exams.comp.join.link}
        </Link>
      </PageHero>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4">
        {/* Build-your-own quiz, progress and saved questions */}
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <Link href={href(locale, "/exams/practice")} className="hero-pattern group flex items-center gap-4 rounded-3xl p-5 text-white sm:p-6">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
              <Shuffle className="size-7" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-display text-xl">
                {t.exams.buildQuiz} <Sparkles className="size-4 text-accent" />
              </span>
              <span className="mt-1 block text-sm text-white/80">{t.exams.buildQuizText}</span>
            </span>
          </Link>
          <PracticeCard
            locale={locale}
            labels={{ streak: t.exams.streak, accuracy: t.exams.accuracy, taken: t.dashboard.taken, savedQuestions: t.exams.savedQuestions, savedQuestionsText: t.exams.savedQuestionsText }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3">
          <nav aria-label={t.exams.filterLevel} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={qs({ level: undefined, subject: undefined })} className={chip(!level)}>
              {t.exams.all}
            </Link>
            <ForMeChip locale={locale} levels={levels.map((l) => ({ id: l.id, slug: l.slug }))} label={t.exams.forMe} activeLevel={level ?? null} activeGroup={activeGroup ?? null} />
            {levels.map((l) => (
              <Link key={l.id} href={qs({ level: l.id, subject: undefined, group: undefined })} className={chip(level === l.id)}>
                {l.name} <span className="opacity-60">({formatNumber(l.n, locale)})</span>
              </Link>
            ))}
          </nav>
          {grouped && (
            <nav aria-label={t.onboarding.groupTitle} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              <Link href={qs({ group: undefined, subject: undefined })} className={cn(chip(!activeGroup), "min-h-9 py-1.5 text-xs")}>
                {t.onboarding.groupTitle.replace(/[?？]$/, "")}: {t.exams.all}
              </Link>
              {(["science", "commerce", "humanities"] as const).map((g) => (
                <Link key={g} href={qs({ group: g, subject: undefined })} className={cn(chip(activeGroup === g), "min-h-9 py-1.5 text-xs")}>
                  {t.onboarding.groups[g]}
                </Link>
              ))}
            </nav>
          )}
          <nav aria-label={t.exams.filterMode} className="flex gap-2">
            {([undefined, "practice", "live"] as const).map((m) => (
              <Link key={m ?? "all"} href={qs({ mode: m })} className={cn(chip(mode === m || (!m && mode !== "live" && mode !== "practice")), "min-h-9 py-1.5 text-xs")}>
                {m ? t.exams.modes[m] : t.exams.allModes}
              </Link>
            ))}
          </nav>
          {subjectChips.length > 1 && (
            <nav aria-label={t.exams.filterSubject} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              <Link href={qs({ subject: undefined })} className={cn(chip(!subject), "min-h-9 py-1.5 text-xs")}>
                {t.exams.filterSubject}: {t.exams.all}
              </Link>
              {subjectChips.map((s) => (
                <Link key={s.id} href={qs({ subject: s.id })} className={cn(chip(subject === s.id), "min-h-9 py-1.5 text-xs")}>
                  {s.name}
                </Link>
              ))}
            </nav>
          )}
        </div>

        {shown.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={level || subject || q || activeGroup || mode ? t.exams.noMatch : t.exams.empty} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((item, i) => (
              <Fragment key={item.exam.id}>
                <ExamCard item={item} locale={locale} headingLevel="h2" />
                {i === Math.min(shown.length, 6) - 1 && <AdSlot slot="list-inline" className="col-span-full" />}
              </Fragment>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
