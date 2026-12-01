import { notFound } from "next/navigation";

import { ArticleForm } from "@/components/admin/forms/article-form";
import { AdminHeader } from "@/components/admin/ui";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export default async function NewArticle({ params }: PageProps<"/[lang]/admin/articles/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "editor");
  return (
    <>
      <AdminHeader title="New article" />
      <ArticleForm sections={await sectionsWithCategories()} base={`/${lang}/admin/articles`} isAdmin={roleAtLeast(user.role, "admin")} />
    </>
  );
}
