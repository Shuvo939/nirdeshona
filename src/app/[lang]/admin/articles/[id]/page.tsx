import { notFound } from "next/navigation";

import { ArticleForm } from "@/components/admin/forms/article-form";
import { ApproveButton } from "@/components/admin/approve-button";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { articleVisibility, visibilityClass } from "@/lib/admin/visibility";
import { getArticleAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export default async function EditArticle({ params }: PageProps<"/[lang]/admin/articles/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireRole(lang, "editor");
  const [article, sections] = await Promise.all([getArticleAdmin(id), sectionsWithCategories()]);
  if (!article) notFound();
  const sec = sections.find((s) => s.id === article.sectionId);
  const cat = sec?.categories.find((c) => c.id === article.categoryId);
  return (
    <>
      <AdminHeader title="Edit article" action={<Badge value={article.status} />} />
      <VisibilityNote
        v={articleVisibility({ status: article.status, locale: article.locale, expertReview: !!sec?.requiresExpertReview })}
        approve={article.status === "review" && roleAtLeast(user.role, "admin") ? article.id : null}
        live={article.status === "published" ? `/${article.locale}/${sec?.slug}/${cat?.slug ?? "general"}/${article.slug}` : null}
      />
      <ArticleForm
        sections={sections}
        article={article}
        base={`/${lang}/admin/articles`}
        viewHref={`/${article.locale}/${sec?.slug}/${cat?.slug ?? "general"}/${article.slug}`}
        isAdmin={roleAtLeast(user.role, "admin")}
      />
    </>
  );
}

function VisibilityNote({ v, approve, live }: { v: ReturnType<typeof articleVisibility>; approve: string | null; live: string | null }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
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
