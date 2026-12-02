import type { Metadata } from "next";
import { Bookmark, ClipboardCheck, Flame, Search, Shuffle, Sparkles, Target } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ExamCard } from "@/components/exam/exam-card";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { examFacets, listOpenExams } from "@/lib/content/queries";
import { myPractice } from "@/lib/exam/stats";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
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
  const q = one(sp.q)?.slice(0, 60);
  const t = getDict(locale);
  const bn = locale === "bn";

  const user = await getSessionUser();
  const [items, facets, practice] = await Promise.all([
    listOpenExams(locale, {
      levelId: level && UUID.test(level) ? level : undefined,
      subjectId: subject && UUID.test(subject) ? subject : undefined,
      mode: mode === "live" || mode === "practice" ? mode : undefined,
      q,
    }),
    examFacets(locale),
    user ? myPractice(user.id).catch(() => null) : null,
  ]);

  const levels = [...new Map(facets.map((f) => [f.levelId, { id: f.levelId, name: bn ? f.levelBn : f.levelEn, n: 0 }])).values()];
  for (const f of facets) levels.find((l) => l.id === f.levelId)!.n += f.n;
  const subjects = facets.filter((f) => !level || f.levelId === level);
  const subjectChips = [...new Map(subjects.map((f) => [f.subjectId, { id: f.subjectId, name: bn ? f.subjectBn : f.subjectEn }])).values()];
  const totalExams = levels.reduce((s, l) => s + l.n, 0);
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { level, subject, mode, q, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return href(locale, `/exams${s ? `?${s}` : ""}`);
  };
  const chip = (active: boolean) =>
    cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40 hover:text-primary");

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
        <form action={href(locale, "/exams")} method="get" className="mt-5 flex max-w-xl items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-4 shadow-soft focus-within:border-primary">
          {level && <input type="hidden" name="level" value={level} />}
          {subject && <input type="hidden" name="subject" value={subject} />}
          <Search className="size-4 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.exams.searchExams} aria-label={t.exams.searchExams} className="h-10 min-w-0 flex-1 bg-transparent outline-none" />
          <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.ui.search}</button>
        </form>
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
          {practice && practice.attempts > 0 ? (
            <Link href={href(locale, "/dashboard")} className="grid grid-cols-3 gap-2 rounded-3xl border border-border bg-card p-4 text-center shadow-soft hover:border-primary/30">
              <span>
                <Flame className="mx-auto size-5 text-accent" />
                <span className="mt-1 block font-display text-2xl">{formatNumber(practice.streak, locale)}</span>
                <span className="text-xs text-muted-foreground">{t.exams.streak}</span>
              </span>
              <span>
                <Target className="mx-auto size-5 text-primary" />
                <span className="mt-1 block font-display text-2xl">{formatNumber(practice.answered ? Math.round((practice.correct / practice.answered) * 100) : 0, locale)}%</span>
                <span className="text-xs text-muted-foreground">{t.exams.accuracy}</span>
              </span>
              <span>
                <ClipboardCheck className="mx-auto size-5 text-primary" />
                <span className="mt-1 block font-display text-2xl">{formatNumber(practice.attempts, locale)}</span>
                <span className="text-xs text-muted-foreground">{t.dashboard.taken}</span>
              </span>
            </Link>
          ) : (
            <Link href={href(locale, user ? "/exams/saved" : "/login")} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft hover:border-primary/30">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                <Bookmark className="size-6" />
              </span>
              <span>
                <span className="block font-semibold">{t.exams.savedQuestions}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{t.exams.savedQuestionsText}</span>
              </span>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3">
          <nav aria-label={t.exams.filterLevel} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={qs({ level: undefined, subject: undefined })} className={chip(!level)}>
              {t.exams.all}
            </Link>
            {levels.map((l) => (
              <Link key={l.id} href={qs({ level: l.id, subject: undefined })} className={chip(level === l.id)}>
                {l.name} <span className="opacity-60">({formatNumber(l.n, locale)})</span>
              </Link>
            ))}
          </nav>
          {subjectChips.length > 1 && (
            <nav aria-label={t.exams.filterSubject} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              <Link href={qs({ subject: undefined })} className={cn(chip(!subject), "py-1.5 text-xs")}>
                {t.exams.filterSubject}: {t.exams.all}
              </Link>
              {subjectChips.map((s) => (
                <Link key={s.id} href={qs({ subject: s.id })} className={cn(chip(subject === s.id), "py-1.5 text-xs")}>
                  {s.name}
                </Link>
              ))}
            </nav>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyArt title={t.section.emptyTitle} text={level || subject || q ? t.exams.noMatch : t.exams.empty} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ExamCard key={item.exam.id} item={item} locale={locale} headingLevel="h2" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
