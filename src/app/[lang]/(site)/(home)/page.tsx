import { ArrowRight, ArrowUpRight, Bot, CheckCircle2, ClipboardCheck, Download, FileText, FolderOpen, Library, ListChecks, Quote as QuoteIcon, ShieldCheck, Timer, Trophy, UserCheck } from "lucide-react";
import Link from "@/components/ui/link";
import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";

import { ArticleCard } from "@/components/content/article-card";
import { CourseCard } from "@/components/course/course-card";
import { ExamCard } from "@/components/exam/exam-card";
import { AdSlot } from "@/components/ads/ad-slot";
import { HeroArt } from "@/components/illustrations/art";
import { CountUp } from "@/components/home/count-up";
import { SearchBar } from "@/components/search/search-dialog";
import { Icon } from "@/components/ui/icon";
import { Blueprint } from "@/components/ui/page-hero";
import { pillars, services } from "@/config/site";
import { getNavTree, getSiteStats, listArticles, listDocuments, listOpenExams, quoteOfTheDay } from "@/lib/content/queries";
import { listCourses } from "@/lib/courses";
import { ictCourseCard } from "@/lib/ict/find";
import { tintOf } from "@/lib/content/tint";
import { isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";
import { CustomBlock } from "@/components/home/custom-block";
import { CircularsSection, CommunitySection, FaqSection, ToolsSection } from "@/components/home/site-blocks";
import { popularBlogPosts } from "@/lib/blog/feed";
import { listCirculars } from "@/lib/circulars";
import { dhakaToday } from "@/lib/circulars/rules";
import { listQuestions } from "@/lib/forum";
import { SectionHead } from "@/components/home/section-head";
import { isBuiltIn, type BuiltInKind } from "@/lib/home/blocks";
import { getHomeBlocks } from "@/lib/home/layout";
import { siteLd } from "@/lib/seo/json-ld";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return { alternates: { canonical: `/${lang}`, languages: { bn: "/bn", en: "/en", "x-default": "/bn" } } };
}

function Stat({ icon, value, label, locale, tint }: { icon: ReactNode; value: number; label: string; locale: Locale; tint: string }) {
  return (
    <div className="flex items-center gap-3 p-4 sm:p-5">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", tint)}>{icon}</span>
      <span>
        <span className="block font-display text-2xl leading-none text-brand-deep sm:text-[1.7rem]">
          <CountUp value={value} locale={locale} />
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}

// Cached for everyone; rebuilt in the background at most every 5 minutes (or at once on edits).
export const revalidate = 3600;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "bn";
  const bn = locale === "bn";
  const t = getDict(locale);
  const blocks = await getHomeBlocks();
  const on = new Set(blocks.filter((b) => !b.hidden).map((b) => b.kind));
  // Hidden blocks cost nothing: their queries are skipped.
  const skip = <T,>(kind: string, empty: T, load: () => Promise<T>) => (on.has(kind as BuiltInKind) ? load() : Promise.resolve(empty));
  const noStats = { articles: 0, exams: 0, questions: 0, documents: 0 };
  const today = dhakaToday();
  const [latest, tree, stats, exams, docs, quote, courses, circularRows, questions, blogPosts] = await Promise.all([
    skip("latest", [], () => listArticles({ locale, limit: 6 })),
    getNavTree(),
    skip("stats", noStats as Awaited<ReturnType<typeof getSiteStats>>, () => getSiteStats(locale)),
    skip("exams", [], () => listOpenExams(locale)),
    skip("docs", [], () => listDocuments()),
    skip("docs", null, () => quoteOfTheDay(locale)),
    skip("courses", [], () => listCourses(locale).catch(() => []).then((r) => [ictCourseCard(locale), ...r])),
    skip("circulars", [], () => listCirculars({ view: "open", kind: null, q: null, limit: 3, offset: 0, today }).then((r) => r.rows.map((x) => x.c)).catch(() => [])),
    skip("community", [], () => listQuestions({ sort: "active", limit: 4 }).catch(() => [])),
    skip("community", [], () => popularBlogPosts(locale, 3).catch(() => [])),
  ]);
  const statsFirst = blocks.find((b) => !b.hidden)?.kind === "stats";
  // A pillar is a blog topic ("/blog/education"): its sub-categories; otherwise a section's categories.
  const catsOf = (path: string) => {
    const [first, second] = path.split("/");
    if (second) return tree.find((s) => s.slug === first)?.categories.find((c) => c.slug === second)?.children ?? [];
    return tree.find((s) => s.slug === first)?.categories ?? [];
  };
  const catHref = (pillar: string, cat: string) => (pillar.startsWith("/blog/") ? `/blog/${cat}` : `${pillar}/${cat}`);

  const quick = [
    ...(tree.length ? tree.map((s) => ({ href: `/${s.slug}`, label: bn ? s.nameBn : s.nameEn, icon: s.icon, section: s.slug })) : pillars.map((p) => ({ href: p.href, label: bn ? p.titleBn : p.titleEn, icon: p.icon, section: p.key }))),
  ].slice(0, 6);

  const section: Record<BuiltInKind, () => ReactNode> = {
    stats: () => (
      <>
          <section className={cn("mx-auto max-w-6xl px-4", !statsFirst && "mt-12 sm:mt-20")}>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border shadow-soft lg:grid-cols-4 [&>*]:bg-card">
              <Stat icon={<FileText className="size-5" />} tint="tint-blue" value={stats.articles} label={t.home.statArticles} locale={locale} />
              <Stat icon={<ClipboardCheck className="size-5" />} tint="tint-violet" value={stats.exams} label={t.home.statExams} locale={locale} />
              <Stat icon={<ListChecks className="size-5" />} tint="tint-green" value={stats.questions} label={t.home.statQuestions} locale={locale} />
              <Stat icon={<FolderOpen className="size-5" />} tint="tint-teal" value={stats.documents} label={t.home.statDocuments} locale={locale} />
            </div>
          </section>
      </>
    ),
    pillars: () => (
      <>
          <section id="pillars" className="mx-auto mt-12 max-w-6xl scroll-mt-24 px-4 sm:mt-20">
            <SectionHead title={t.home.pillars} text={t.home.pillarsText} />
            <div className="grid gap-4 sm:grid-cols-2">
              {pillars.map((p) => {
                const cats = catsOf(p.href.slice(1)).slice(0, 6);
                return (
                  <div key={p.key} className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-soft transition hover:shadow-hover">
                    <Link href={href(locale, p.href)} className="flex items-center gap-4">
                      <span className={cn("grid size-13 place-items-center rounded-2xl", tintOf(p.key))}>
                        <Icon name={p.icon} className="size-6" />
                      </span>
                      <span>
                        <span className="block font-display text-2xl text-brand-deep transition group-hover:text-primary">{bn ? p.titleBn : p.titleEn}</span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{bn ? p.trailBn : p.trailEn}</span>
                      </span>
                    </Link>
                    {cats.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {cats.map((c) => (
                          <Link
                            key={c.slug}
                            href={href(locale, catHref(p.href, c.slug))}
                            className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-foreground/80 transition hover:text-primary"
                          >
                            {bn ? c.nameBn : c.nameEn}
                          </Link>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
                      <Link href={href(locale, p.href)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary">
                        {t.ui.viewAll} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                      </Link>
                      {"extra" in p && (
                        <Link href={href(locale, p.extra.href)} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary">
                          {bn ? p.extra.titleBn : p.extra.titleEn} <ArrowRight className="size-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
      </>
    ),
    exams: () => (
      <>
          <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20">
            <SectionHead title={t.home.openExams} text={t.home.openExamsText} action={{ href: href(locale, "/exams"), label: t.home.allExams }} />
            {exams.length > 0 ? (
              <div className="nd-rail grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {exams.slice(0, 3).map((item) => (
                  <ExamCard key={item.exam.id} item={item} locale={locale} />
                ))}
              </div>
            ) : (
              <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.exams.empty}</p>
            )}

            <div className="mt-8 overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
              <div className="grid lg:grid-cols-[18rem_1fr]">
                <div className="relative overflow-hidden bg-secondary/60 p-6 sm:p-7">
                  <div className="blueprint__grid opacity-60" aria-hidden />
                  <span className="relative grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
                    <Bot className="size-6" />
                  </span>
                  <h3 className="relative mt-4 font-display text-2xl text-brand-deep">{t.home.howTitle}</h3>
                  <p className="relative mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{t.home.howText}</p>
                </div>
                <ol className="grid gap-px bg-border sm:grid-cols-2">
                  {t.home.how.map((step, i) => {
                    const icons = [Timer, ListChecks, Bot, UserCheck];
                    const I = icons[i] ?? ShieldCheck;
                    return (
                      <li key={step.t} className="flex gap-4 bg-card p-5 sm:p-6">
                        <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                          <I className="size-5" />
                          <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[0.7rem] font-bold text-primary-foreground">
                            {bn ? "১২৩৪"[i] : i + 1}
                          </span>
                        </span>
                        <span>
                          <span className="block font-semibold">{step.t}</span>
                          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{step.d}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </section>
      </>
    ),
    circulars: () => <CircularsSection rows={circularRows} today={today} locale={locale} />,
    community: () => <CommunitySection questions={questions} posts={blogPosts} locale={locale} />,
    tools: () => <ToolsSection locale={locale} />,
    faq: () => <FaqSection locale={locale} />,
    courses: () => (
      <>
          {courses.length > 0 && (
            <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20">
              <SectionHead title={t.courses.title} text={t.courses.subtitle} action={{ href: href(locale, "/courses"), label: t.courses.browse }} />
              <div className="nd-rail grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[...courses]
                  .sort((a, b) => Number(b.featured) - Number(a.featured))
                  .slice(0, 3)
                  .map((c) => (
                    <CourseCard key={c.id} c={c} locale={locale} />
                  ))}
              </div>
            </section>
          )}
      </>
    ),
    latest: () => (
      <>
          {latest.length > 0 && (
            <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20">
              <SectionHead title={t.home.latest} text={t.home.latestText} />
              <div className="nd-rail grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {latest.map((a) => (
                  <ArticleCard key={a.id} a={a} locale={locale} />
                ))}
              </div>
            </section>
          )}
      </>
    ),
    docs: () => (
      <>
          <section className="mx-auto mt-20 grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-5 px-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl text-brand-deep">{t.home.docsTitle}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t.home.docsText}</p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                  <Library className="size-5" />
                </span>
              </div>
              {docs.length > 0 ? (
                <ul className="flex flex-col divide-y divide-border">
                  {docs.slice(0, 4).map((d) => (
                    <li key={d.id}>
                      <a href={d.fileKey ? `/api/documents/${d.id}/download` : (d.sourceUrl ?? href(locale, "/documents"))} rel="nofollow" className="group flex items-center gap-3 py-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-primary">
                          <FileText className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium group-hover:text-primary">{pick(d, "title", locale)}</span>
                        {d.fileKey ? <Download className="size-4 text-muted-foreground group-hover:text-primary" /> : <ArrowUpRight className="size-4 text-muted-foreground" />}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-muted p-5 text-sm text-muted-foreground">{t.documents.empty}</p>
              )}
              <Link href={href(locale, "/documents")} className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary">
                {t.ui.viewAll} <ArrowRight className="size-4" />
              </Link>
            </div>

            <figure className="hero-pattern relative flex flex-col justify-between overflow-hidden rounded-3xl p-7 text-white shadow-soft">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-white/75">
                  <QuoteIcon className="size-4 text-accent" /> {t.home.quoteTitle}
                </p>
                <blockquote className="mt-4 font-display text-xl leading-relaxed sm:text-2xl">
                  {quote ? quote.text : bn ? "জ্ঞানই শক্তি, আর সঠিক নির্দেশনা সেই শক্তিকে পথ দেখায়।" : "Knowledge is power; good guidance shows it the way."}
                </blockquote>
              </div>
              <figcaption className="mt-6 text-sm text-white/75">— {quote ? [quote.author, quote.source].filter(Boolean).join(", ") : t.brand}</figcaption>
              <Link href={href(locale, "/quotes")} className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/20">
                {t.ui.more} <ArrowRight className="size-4" />
              </Link>
            </figure>
          </section>
      </>
    ),
    services: () => (
      <>
          <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20">
            <SectionHead title={t.home.services} text={t.home.servicesText} />
            <div className="grid gap-4 sm:grid-cols-3">
              {services.map((s) => (
                <Link
                  key={s.key}
                  href={s.href.startsWith("/") ? `/${locale}${s.href}` : s.href}
                  className={cn(
                    "group flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft transition",
                    s.live ? "hover:shadow-hover" : "opacity-90",
                  )}
                >
                  <span>
                    <span className="block font-semibold">{bn ? s.titleBn : s.titleEn}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{s.href.startsWith("/") ? `nirdeshona.com${s.href}` : s.href.replace("https://", "")}</span>
                  </span>
                  {s.live ? (
                    <ArrowUpRight className="size-5 text-primary transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  ) : (
                    <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-warning">{t.home.soon}</span>
                  )}
                </Link>
              ))}
            </div>
          </section>
      </>
    ),
    cta: () => (
      <>
          <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20">
            <div className="hero-pattern relative overflow-hidden rounded-3xl px-4 py-9 text-center text-white sm:px-10 sm:py-14">
              <h2 className="font-display text-[1.6rem] leading-snug sm:text-4xl">{t.home.ctaTitle}</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">{t.home.ctaText}</p>
              <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-7 sm:flex sm:justify-center sm:gap-3">
                <Link href={href(locale, "/signup")} className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 py-2.5 text-sm font-semibold text-on-accent shadow-soft transition hover:shadow-hover hover:brightness-105 sm:gap-2 sm:px-6 sm:py-3 sm:text-base">
                  <span className="sm:hidden">{t.home.ctaButtonShort}</span>
                  <span className="hidden sm:inline">{t.home.ctaButton}</span> <ArrowRight className="size-4 shrink-0" />
                </Link>
                <Link href={href(locale, "/exams")} className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-3 py-2.5 text-sm font-semibold ring-1 ring-white/30 transition hover:bg-white/20 sm:gap-2 sm:px-6 sm:py-3 sm:text-base">
                  <ClipboardCheck className="size-4 shrink-0 sm:size-5" /> {t.home.startExam}
                </Link>
              </div>
            </div>
          </section>
      </>
    ),
  };

  return (
    <>
      <JsonLd data={siteLd(locale)} />
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden">
        <Blueprint />
        <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-9 sm:pb-16 sm:pt-14">
          <div className="grid items-center gap-1 sm:gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
            <div className="text-center lg:text-left">
              <h1 className="mx-auto whitespace-nowrap text-[clamp(1.65rem,8.2vw,3.6rem)] leading-[1.2] sm:mt-5 lg:mx-0">{t.home.heroTitle}</h1>
              <p className="mx-auto mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground sm:mt-4 sm:text-lg lg:mx-0">{t.home.heroText}</p>
              <div className="mx-auto mt-5 max-w-xl sm:mt-7 lg:mx-0">
                <SearchBar placeholder={t.ui.searchPlaceholder} large />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground sm:mt-5 sm:gap-x-5 sm:text-sm lg:justify-start">
                {t.home.trust.map((x) => (
                  <span key={x} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4" /> {x}
                  </span>
                ))}
              </div>
            </div>
            <div className="mx-auto -mt-1 w-full max-w-[17rem] sm:mt-0 sm:max-w-md lg:max-w-none">
              <HeroArt />
            </div>
          </div>

          {/* A centred wrap (four a row on phones, eight on computers), so a short last row never leaves one tile alone at the left. */}
          <nav aria-label={t.home.quick} className="mx-auto mt-5 flex max-w-4xl flex-wrap justify-center gap-2 sm:mt-10 sm:gap-3 [&>a]:w-[calc((100%-1.5rem)/4)] sm:[&>a]:w-[calc((100%-2.25rem)/4)] lg:[&>a]:w-[calc((100%-5.25rem)/8)]">
            {quick.map((q) => (
              <Link
                key={q.href}
                href={href(locale, q.href)}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card/90 px-1 py-3 shadow-soft hover:shadow-hover transition hover:-translate-y-0.5 sm:py-4"
              >
                <span className={cn("grid size-10 place-items-center rounded-xl transition group-hover:scale-105 sm:size-11", tintOf(q.section))}>
                  <Icon name={q.icon} section={q.section} className="size-5" />
                </span>
                <span className="line-clamp-2 w-full px-0.5 text-center text-[0.78rem] leading-tight font-medium sm:text-sm">{q.label}</span>
              </Link>
            ))}
            <Link
              href={href(locale, "/exams")}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-primary/25 bg-primary px-1 py-3 text-primary-foreground shadow-soft hover:shadow-hover transition hover:-translate-y-0.5 sm:py-4"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-white/15 sm:size-11">
                <ClipboardCheck className="size-5" />
              </span>
              <span className="line-clamp-2 w-full px-0.5 text-center text-[0.78rem] leading-tight font-semibold sm:text-sm">{t.nav.exams}</span>
            </Link>
            <Link
              href={href(locale, "/dashboard")}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card/90 px-1 py-3 shadow-soft hover:shadow-hover transition hover:-translate-y-0.5 sm:py-4"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent transition group-hover:bg-accent group-hover:text-on-accent sm:size-11">
                <Trophy className="size-5" />
              </span>
              <span className="line-clamp-2 w-full px-0.5 text-center text-[0.78rem] leading-tight font-medium sm:text-sm">{t.nav.results}</span>
            </Link>
          </nav>
        </div>
      </section>

      <AdSlot slot="home-top" className="mt-6 px-4" />
      {blocks.map((b) => (b.hidden ? null : <Fragment key={b.id}>{isBuiltIn(b) ? section[b.kind]() : <CustomBlock b={b} locale={locale} />}</Fragment>))}
    </>
  );
}
