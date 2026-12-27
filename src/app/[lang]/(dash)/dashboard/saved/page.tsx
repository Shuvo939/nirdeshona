import type { Metadata } from "next";
import { BookMarked, FileText, GraduationCap, MessageSquareText, WifiOff } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { articleHref } from "@/components/content/article-card";
import { SavedList } from "@/components/dashboard/saved-list";
import { SavedQuestions } from "@/components/exam/saved-questions";
import { EmptyArt } from "@/components/illustrations/art";
import { ThreadCard } from "@/components/feed/thread-card";
import { threadCardLabels } from "@/lib/feed/labels";
import { savedThreads } from "@/lib/feed/mixed";
import { OfflineList } from "@/components/offline/offline-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { getSections, savedArticles } from "@/lib/content/queries";
import { myWishlist } from "@/lib/courses";
import { folders as myFolders, savedQuestions } from "@/lib/exam/saved";
import { formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { practiceText } from "@/lib/i18n/practice";
import { publicUrl } from "@/lib/storage/url";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const TABS = ["articles", "posts", "questions", "courses", "offline"] as const;
type Tab = (typeof TABS)[number];

/**
 * Everything a member kept, in one place with tabs: saved articles, saved questions (from results,
 * with answer and explanation), courses saved for later and pages kept on this device for offline reading.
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
  const Q = practiceText(lang).saved;
  const asked = typeof sp.tab === "string" && (TABS as readonly string[]).includes(sp.tab) ? (sp.tab as Tab) : null;

  // Both lists are read: the tab chips show their sizes, and an empty first tab opens the other one.
  const [articles, questions, courses, posts, folders] = await Promise.all([
    savedArticles(user.id, 300).catch(() => []),
    savedQuestions(user.id).catch(() => []),
    myWishlist(user.id).catch(() => []),
    savedThreads(user.id, lang).catch(() => []),
    myFolders(user.id).catch(() => []),
  ]);
  const tab: Tab = asked ?? (articles.length === 0 && posts.length > 0 ? "posts" : articles.length === 0 && questions.length > 0 ? "questions" : "articles");
  const sections = tab === "articles" ? await getSections().catch(() => []) : [];
  const sectionName = (slug: string) => {
    const s = sections.find((x) => x.slug === slug);
    return s ? pick(s, "name", lang) : slug;
  };
  const tabs: [Tab, typeof FileText, string, number | null][] = [
    ["articles", FileText, P.savedTabs.articles, articles.length],
    ["posts", MessageSquareText, P.savedTabs.posts, posts.length],
    ["questions", BookMarked, P.savedTabs.questions, questions.length],
    ["courses", GraduationCap, P.savedTabs.courses, courses.length],
    ["offline", WifiOff, P.savedTabs.offline, null],
  ];

  return (
    <>
      <PageHero title={t.dashboard.nav.saved} text={P.savedHub} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.saved }]} compact />
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 pb-8 sm:gap-4">
        {/* Underlined tabs in a white bar (like the profile's), not big pills. */}
        <nav aria-label={t.dashboard.nav.saved} className="nd-scroll-x -mx-4 flex overflow-x-auto bg-card px-2 shadow-soft sm:mx-0 sm:rounded-2xl">
          {tabs.map(([id, Icon, label, count]) => (
            <Link
              key={id}
              href={href(lang, `/dashboard/saved?tab=${id}`)}
              aria-current={tab === id ? "page" : undefined}
              data-tab={id}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-1.5 px-3.5 py-3.5 text-sm font-semibold transition",
                tab === id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab === id && <span aria-hidden className="absolute inset-x-2.5 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
              <Icon className="size-4" />
              {label}
              {count != null && (
                <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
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

        {tab === "posts" &&
          (posts.length === 0 ? (
            <EmptyArt title={P.savedTabs.posts} text={P.postsEmpty} />
          ) : (
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
              {posts.map((x) => (
                <ThreadCard key={x.id} t={x} locale={lang} L={threadCardLabels(t)} community={t.community} />
              ))}
            </div>
          ))}
        {tab === "questions" &&
          (questions.length === 0 ? (
            <EmptyArt title={Q.emptyTitle} text={Q.emptyText} action={<Link href={href(lang, "/exams/practice")} className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background">{Q.emptyGo}</Link>} />
          ) : (
            <SavedQuestions
              locale={lang}
              t={t.exams}
              q={t.quiz}
              folders={folders}
              items={questions.map((x) => ({
                id: x.id,
                type: x.type,
                language: x.language,
                stem: x.stem,
                parent: x.parent,
                explanation: x.explanation,
                savedAt: x.created_at,
                options: x.options,
                answer: x.numeric != null ? String(x.numeric) : x.accepted?.[0] || x.model || null,
                note: x.note,
                folderId: x.folder_id,
                difficulty: x.difficulty,
                subjectId: x.subject_id,
                subject: bn ? x.subject_bn : (x.subject_en ?? x.subject_bn),
                chapterId: x.chapter_id,
                chapter: bn ? x.chapter_bn : (x.chapter_en ?? x.chapter_bn),
                wrong: x.wrong,
                again: x.again,
                mastered: x.mastered,
              }))}
            />
          ))}

        {tab === "courses" &&
          (courses.length === 0 ? (
            <EmptyArt title={P.savedTabs.courses} text={P.coursesEmpty} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-saved-courses>
              {courses.map((c) => {
                const cover = publicUrl(c.coverKey);
                return (
                  <li key={c.id}>
                    <Link href={href(c.locale === "en" ? "en" : "bn", `/courses/${c.slug}`)} className="flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-soft transition hover:shadow-hover">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="grid aspect-[16/9] place-items-center bg-muted text-muted-foreground">
                          <GraduationCap className="size-8" />
                        </span>
                      )}
                      <span className="flex flex-1 flex-col gap-1 p-4">
                        <span className="font-semibold leading-snug">{c.title}</span>
                        {c.subtitle && <span className="line-clamp-2 text-sm text-muted-foreground">{c.subtitle}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}

        {tab === "offline" && <OfflineList locale={lang} labels={t.ui.offline} />}
      </div>
    </>
  );
}
