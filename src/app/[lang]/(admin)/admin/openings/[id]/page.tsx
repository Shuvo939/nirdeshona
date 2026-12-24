import { notFound } from "next/navigation";

import { OpeningForm } from "@/components/admin/forms/opening-form";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getOpeningAdmin, listApplications } from "@/lib/work";

export const metadata = { title: "Edit opening" };

/** New (`/new`) or edit one opening. */
export default async function OpeningEdit({ params }: PageProps<"/[lang]/admin/openings/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "admin");
  const isNew = id === "new";
  const o = isNew ? null : /^[0-9a-f-]{36}$/.test(id) ? await getOpeningAdmin(id) : null;
  if (!isNew && !o) notFound();
  const applications = o ? (await listApplications({ status: null, openingId: o.id, limit: 1, offset: 0 })).total : 0;
  return (
    <>
      <AdminHeader
        title={o ? "Edit opening" : "New opening"}
        text={o && applications ? `${applications} ${applications === 1 ? "application" : "applications"} — it can be closed, not deleted.` : undefined}
        action={
          o ? (
            <Link className={btnGhost} href={`/${lang}/work-with-us/${o.slug}`}>
              {o.status === "draft" ? "Preview" : "View"}
            </Link>
          ) : undefined
        }
      />
      <OpeningForm o={o ?? undefined} base={`/${lang}/admin/openings`} applications={applications} />
    </>
  );
}
