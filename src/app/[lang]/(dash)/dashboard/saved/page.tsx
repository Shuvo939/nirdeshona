import type { Metadata } from "next";
import { BookMarked, FileText, WifiOff } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { articleHref } from "@/components/content/article-card";
import { SavedList } from "@/components/dashboard/saved-list";
import { SavedQuestions } from "@/components/exam/saved-questions";
import { EmptyArt } from "@/components/illustrations/art";
import { OfflineList } from "@/components/offline/offline-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { getSections, savedArticles } from "@/lib/content/queries";
import { savedQuestions } from "@/lib/exam/stats";
import { formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const TABS = ["articles", "questions", "offline"] as const;
type Tab = (typeof TABS)[number];

/**
 * Everything a member kept, in one place with tabs: saved articles, saved questions (from results,
 * with answer and explanation) and pages kept on this device for offline reading.
 * /exams/saved redirects here (?tab=questions) in src/proxy.ts.
 */
export default async function SavedPage({ params, searchParams }: PageProps<"/[lang]/dashboard/saved">) {
  const { lang } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/saved`);
  const t = getDict(lang);
  const P = t.dashboard.pages;
  const bn = lang === "bn";
  const asked = typeof sp.tab === "string" && (TABS as readonly string[]).includes(sp.tab) ? (sp.tab as Tab) : null;

  // Both lists are read: the tab chips show their sizes, and an empty first tab opens the other one.
  const [articles, questions] = await Promise.all([savedArticles(user.id, 300).catch(() => []), savedQuestions(user.id).catch(() => [])]);
  const tab: Tab = asked ?? (articles.length === 0 && questions.length > 0 ? "questions" : "articles");
  const sections = tab === "articles" ? await getSections().catch(() => []) : [];
  const sectionName = (slug: string) => {
    const s = sections.find((x) => x.slug === slug);
    return s ? pick(s, "name", lang) : slug;
  };
  const tabs: [Tab, typeof FileText, string, number | null][] = [
    ["articles", FileText, P.savedTabs.articles, articles.length],
    ["questions", BookMarked, P.savedTabs.questions, questions.length],
    ["offline", WifiOff, P.savedTabs.offline, null],
  ];

  return (
    <>
      <PageHero title={t.dashboard.nav.saved} text={P.savedHub} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.saved }]} compact />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-8">
        <nav aria-label={t.dashboard.nav.saved} className="nd-scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {tabs.map(([id, Icon, label, count]) => (
            <Link
              key={id}
              href={href(lang, `/dashboard/saved?tab=${id}`)}
              aria-current={tab === id ? "page" : undefined}
              data-tab={id}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                tab === id ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted",
              )}
            >
              <Icon className="size-4" />
              {label}
              {count != null && (
                <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === id ? "bg-background/20" : "bg-muted text-muted-foreground")}>
                  {formatNumber(count, lang)}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {tab === "articles" && (
          <SavedList
            locale={lang}
            labels={{
              search: P.search,
              allSections: P.allSections,
              sortSaved: P.sortSaved,
              sortNew: P.sortNew,
              sortTitle: P.sortTitle,
              removed: P.removed,
              undo: P.undo,
              unsave: P.unsave,
              noMatch: P.noMatch,
              readMin: t.section.minutes,
              empty: t.dashboard.noSaved,
            }}
            items={articles.map((a, i) => ({
              id: a.id,
              title: a.title,
              excerpt: a.excerpt,
              href: articleHref(lang, a),
              cover: publicUrl(a.coverKey),
              section: a.sectionSlug,
              sectionName: sectionName(a.sectionSlug),
              publishedAt: a.publishedAt?.toISOString() ?? null,
              minutes: a.readingMinutes,
              order: i,
            }))}
          />
        )}

        {tab === "questions" &&
          (questions.length === 0 ? (
            <EmptyArt title={t.exams.savedQuestions} text={P.questionsEmpty} />
          ) : (
            <SavedQuestions
              locale={lang}
              t={t.exams}
              q={t.quiz}
              items={questions.map((x) => ({
                id: x.id,
                type: x.type,
                stem: x.stem,
                explanation: x.explanation,
                savedAt: x.created_at,
                options: x.options,
                answer: x.numeric != null ? String(x.numeric) : x.accepted?.[0] || x.model || null,
                note: x.note,
                difficulty: x.difficulty,
                subjectId: x.subject_id,
                subject: bn ? x.subject_bn : (x.subject_en ?? x.subject_bn),
                level: bn ? x.level_bn : (x.level_en ?? x.level_bn),
                chapter: bn ? x.chapter_bn : (x.chapter_en ?? x.chapter_bn),
                wrong: !!x.wrong,
              }))}
            />
          ))}

        {tab === "offline" && <OfflineList locale={lang} labels={t.ui.offline} />}
      </div>
    </>
  );
}
