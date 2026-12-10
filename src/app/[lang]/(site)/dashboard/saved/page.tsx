import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { articleHref } from "@/components/content/article-card";
import { SavedList } from "@/components/dashboard/saved-list";
import { OfflineList } from "@/components/offline/offline-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { getSections, savedArticles } from "@/lib/content/queries";
import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function SavedArticlesPage({ params }: PageProps<"/[lang]/dashboard/saved">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/saved`);
  const t = getDict(lang);
  const P = t.dashboard.pages;
  const [saved, sections] = await Promise.all([savedArticles(user.id, 300).catch(() => []), getSections().catch(() => [])]);
  const sectionName = (slug: string) => {
    const s = sections.find((x) => x.slug === slug);
    return s ? pick(s, "name", lang) : slug;
  };
  return (
    <>
      <PageHero title={t.dashboard.saved} text={t.dashboard.pages.savedText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.saved }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-6">
        <Link href={href(lang, "/exams/saved")} className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
          <Bookmark className="size-4" /> {t.exams.savedQuestions} →
        </Link>
        <OfflineList locale={lang} labels={t.ui.offline} />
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
          items={saved.map((a, i) => ({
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
      </div>
    </>
  );
}
