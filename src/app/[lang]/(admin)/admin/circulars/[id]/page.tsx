import { notFound } from "next/navigation";

import { CircularForm } from "@/components/admin/forms/circular-form";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { circularFormOptions, followerCount, getCircularAdmin } from "@/lib/circulars";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit circular" };

/** New (`/new`) or edit one circular. */
export default async function CircularEdit({ params }: PageProps<"/[lang]/admin/circulars/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/circulars`;
  const isNew = id === "new";
  const c = isNew ? null : /^[0-9a-f-]{36}$/.test(id) ? await getCircularAdmin(id) : null;
  if (!isNew && !c) notFound();
  const [opts, followers] = await Promise.all([circularFormOptions(), c ? followerCount(c.id) : Promise.resolve(0)]);
  return (
    <>
      <AdminHeader
        title={c ? "Edit circular" : "New circular"}
        text={c && followers ? `${followers} ${followers === 1 ? "reader" : "readers"} saved this circular — it can be archived, not deleted.` : undefined}
        action={
          c ? (
            <Link className={btnGhost} href={`/${lang}/circulars/${c.slug}`}>
              {c.status === "published" ? "View" : "Preview"}
            </Link>
          ) : undefined
        }
      />
      <CircularForm c={c ?? undefined} base={base} levels={opts.levels} patterns={opts.patterns} followers={followers} />
    </>
  );
}
