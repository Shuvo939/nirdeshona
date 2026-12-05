import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/content/article-card";
import { EmptyBox } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { savedArticles } from "@/lib/content/queries";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function SavedArticlesPage({ params }: PageProps<"/[lang]/dashboard/saved">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/saved`);
  const t = getDict(lang);
  const saved = await savedArticles(user.id).catch(() => []);
  return (
    <>
      <PageHero title={t.dashboard.saved} text={t.dashboard.pages.savedText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.saved }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-6">
        <Link href={href(lang, "/exams/saved")} className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
          <Bookmark className="size-4" /> {t.exams.savedQuestions} →
        </Link>
        {saved.length === 0 ? (
          <EmptyBox>{t.dashboard.noSaved}</EmptyBox>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((a) => (
              <ArticleCard key={a.id} a={a} locale={lang} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
