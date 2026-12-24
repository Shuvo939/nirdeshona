import { notFound } from "next/navigation";

import { DocumentForm } from "@/components/admin/forms/document-form";
import { AdminHeader } from "@/components/admin/ui";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New document" };

export default async function Page({ params }: PageProps<"/[lang]/admin/documents/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const sections = await sectionsWithCategories();
  const categories = sections.find((s) => s.slug === "documents")?.categories ?? [];
  const doc = undefined;
  return (
    <>
      <AdminHeader title="New document" />
      <DocumentForm categories={categories} doc={doc} base={`/${lang}/admin/documents`} />
    </>
  );
}
