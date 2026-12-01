import { notFound } from "next/navigation";

import { ArticleForm } from "@/components/admin/forms/article-form";
import { AdminHeader, Badge } from "@/components/admin/ui";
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
