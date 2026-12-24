import { notFound } from "next/navigation";

import { NoticeForm } from "@/components/admin/forms/notice-form";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getNoticeAdmin } from "@/lib/notices";

export const metadata = { title: "Edit notice" };

/** New (`/new`) or edit one notice. */
export default async function NoticeEdit({ params }: PageProps<"/[lang]/admin/notices/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const isNew = id === "new";
  const n = isNew ? null : /^[0-9a-f-]{36}$/.test(id) ? await getNoticeAdmin(id) : null;
  if (!isNew && !n) notFound();
  return (
    <>
      <AdminHeader
        title={n ? "Edit notice" : "New notice"}
        action={
          n ? (
            <Link className={btnGhost} href={`/${lang}/notices/${n.slug}`}>
              {n.status === "published" ? "View" : "Preview"}
            </Link>
          ) : undefined
        }
      />
      <NoticeForm n={n ?? undefined} base={`/${lang}/admin/notices`} />
    </>
  );
}
