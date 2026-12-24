import { notFound } from "next/navigation";

import { AdminHeader } from "@/components/admin/ui";
import { TrashList } from "@/components/dashboard/trash-list";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { adminTrash } from "@/lib/trash";

export const metadata = { title: "Trash" };

export default async function AdminTrashPage({ params }: PageProps<"/[lang]/admin/trash">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const rows = await adminTrash();
  const L = getDict("en").trash;
  return (
    <>
      <AdminHeader title="Trash" text="Deleted articles, blog posts, documents and quotes. Editors can restore; admins can delete for good. Everything is erased after 30 days." />
      <TrashList
        staff
        canPurge={roleAtLeast(me.role, "admin")}
        locale="en"
        L={{ ...L, emptyText: "Deleted articles, posts, documents and quotes appear here for 30 days." }}
        items={rows.map((r) => ({ ...r, trashedAt: r.trashedAt.toISOString() }))}
      />
    </>
  );
}
