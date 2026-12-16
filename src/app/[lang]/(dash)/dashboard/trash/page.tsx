import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TrashList } from "@/components/dashboard/trash-list";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myTrash } from "@/lib/trash";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyTrashPage({ params }: PageProps<"/[lang]/dashboard/trash">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/trash`);
  const t = getDict(lang);
  const rows = await myTrash(user.id).catch(() => []);
  return (
    <>
      <PageHero title={t.trash.title} text={t.trash.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.trash.title }]} />
      <div className="mx-auto max-w-3xl px-4 pb-8">
        <TrashList locale={lang} L={t.trash} items={rows.map((r) => ({ ...r, trashedAt: r.trashedAt.toISOString() }))} />
      </div>
    </>
  );
}
