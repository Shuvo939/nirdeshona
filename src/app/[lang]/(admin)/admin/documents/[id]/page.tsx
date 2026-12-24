import { notFound } from "next/navigation";

import { DocumentForm } from "@/components/admin/forms/document-form";
import { AdminHeader } from "@/components/admin/ui";
import { getDocumentAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit document" };

export default async function Page({ params }: PageProps<"/[lang]/admin/documents/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const sections = await sectionsWithCategories();
  const categories = sections.find((s) => s.slug === "documents")?.categories ?? [];
  const doc = /^[0-9a-f-]{36}$/.test(id) ? await getDocumentAdmin(id) : null;
  if (!doc) notFound();
  return (
    <>
      <AdminHeader title="Edit document" />
      <DocumentForm categories={categories} doc={doc} base={`/${lang}/admin/documents`} />
    </>
  );
}
