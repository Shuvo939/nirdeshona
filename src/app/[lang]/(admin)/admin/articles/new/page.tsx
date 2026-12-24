import { notFound } from "next/navigation";

import { ArticleForm } from "@/components/admin/forms/article-form";
import { AdminHeader } from "@/components/admin/ui";
import { getArticleAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { allSeries } from "@/lib/content/series";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New blog post" };

export default async function NewArticle({ params, searchParams }: PageProps<"/[lang]/admin/articles/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "editor");
  // "Write it yourself" from the language tabs: a new version linked to the original.
  const sp = await searchParams;
  const of = typeof sp.translationOf === "string" && /^[0-9a-f-]{36}$/.test(sp.translationOf) ? await getArticleAdmin(sp.translationOf) : null;
  const locale = sp.locale === "en" || sp.locale === "bn" ? sp.locale : null;
  const preset = of && locale && locale !== of.locale ? { sectionId: of.sectionId, categoryId: of.categoryId, coverKey: of.coverKey, locale, translationOf: of.translationOf ?? of.id } : undefined;
  return (
    <>
      <AdminHeader title={preset ? `New ${locale === "en" ? "English" : "Bangla"} version of “${of!.title}”` : "New blog post"} />
      <ArticleForm sections={await sectionsWithCategories()} seriesList={(await allSeries()).map((s) => s.title)} base={`/${lang}/admin/articles`} isAdmin={roleAtLeast(user.role, "admin")} preset={preset} />
    </>
  );
}
