import { notFound } from "next/navigation";

import { ArticleForm } from "@/components/admin/forms/article-form";
import { ApproveButton } from "@/components/admin/approve-button";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { VersionTabs } from "@/components/admin/version-tabs";
import { Markdown } from "@/components/content/markdown";
import { articleVisibility, visibilityClass } from "@/lib/admin/visibility";
import { articleVersionsAdmin, getArticleAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { allSeries, coAuthorList } from "@/lib/content/series";
import { latestJobs, translationConfigured } from "@/lib/content/translate";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit blog post" };

export default async function EditArticle({ params }: PageProps<"/[lang]/admin/articles/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireRole(lang, "editor");
  const [article, sections] = await Promise.all([getArticleAdmin(id), sectionsWithCategories()]);
  if (!article) notFound();
  const [{ versions, original }, jobs, coAuthors, seriesList] = await Promise.all([articleVersionsAdmin(article), latestJobs(article.postId), coAuthorList(article.id), allSeries()]);
  const seriesTitle = seriesList.find((s) => s.id === article.seriesId)?.title ?? "";
  const sec = sections.find((s) => s.id === article.sectionId);
  const cat = sec?.categories.find((c) => c.id === article.categoryId);
  return (
    <>
      <AdminHeader title="Edit blog post" action={<Badge value={article.status} />} />
      <VisibilityNote
        v={articleVisibility({ status: article.status, locale: article.locale, expertReview: !!sec?.requiresExpertReview || !!sec?.categories.find((c) => c.id === article.categoryId)?.expertReview, publishedAt: article.publishedAt })}
        approve={article.status === "review" && roleAtLeast(user.role, "admin") ? article.id : null}
        live={article.status === "published" ? `/${article.locale}/${sec?.slug}/${cat?.slug ?? "general"}/${article.slug}` : null}
      />
      <VersionTabs
        currentId={article.id}
        originalId={article.translationOf ?? article.id}
        versions={versions}
        jobs={jobs}
        base={`/${lang}/admin/articles`}
        aiReady={translationConfigured()}
      />
      {article.translationStatus === "ai_draft" && (
        <p className="mb-4 rounded-2xl bg-accent-soft p-4 text-sm text-brand-deep" data-ai-draft>
          <strong>AI draft.</strong> A machine made this translation. Read all of it against the original below, fix what is wrong, then tick
          “I checked this translation” and save. It can&apos;t be published before that.
        </p>
      )}
      {original && (
        <details className="mb-5 rounded-2xl bg-card p-4" open={article.translationStatus !== "human"}>
          <summary className="cursor-pointer text-sm font-semibold">
            Original ({original.locale === "bn" ? "বাংলা" : "English"}): {original.title}
          </summary>
          <div className="mt-3 max-h-[28rem] overflow-y-auto border-t border-border pt-3">
            {original.excerpt && <p className="mb-3 text-sm text-muted-foreground">{original.excerpt}</p>}
            <Markdown className="prose-nd text-sm">{original.body}</Markdown>
          </div>
        </details>
      )}
      <ArticleForm
        sections={sections}
        article={{ ...article, coAuthors, seriesTitle }}
        seriesList={seriesList.map((s) => s.title)}
        base={`/${lang}/admin/articles`}
        viewHref={`/${article.locale}/${sec?.slug}/${cat?.slug ?? "general"}/${article.slug}`}
        isAdmin={roleAtLeast(user.role, "admin")}
      />
    </>
  );
}

function VisibilityNote({ v, approve, live }: { v: ReturnType<typeof articleVisibility>; approve: string | null; live: string | null }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4">
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${visibilityClass[v.tone]}`}>{v.label}</span>
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">{v.detail}</p>
      {live && (
        <a href={live} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary hover:underline">
          View on site ↗
        </a>
      )}
      {approve && <ApproveButton id={approve} />}
    </div>
  );
}
