import { notFound } from "next/navigation";

import { HomeBlocksEditor } from "@/components/admin/home-blocks";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { getHomeBlocks } from "@/lib/home/layout";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Homepage" };

export default async function HomeBlocksAdmin({ params }: PageProps<"/[lang]/admin/home">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "admin");
  const blocks = await getHomeBlocks();
  return (
    <>
      <AdminHeader
        title="Homepage"
        text="Arrange the sections under the homepage's search box: move them, hide them, or add a notice, a set of links, a guide video or testimonials. Sections with nothing to show (no open circulars, no questions yet) stay out of the page on their own. The top (title, search, quick links) always stays first. Visitors see the change within a few minutes (the homepage is cached)."
      />
      <Card>
        <HomeBlocksEditor initial={blocks} lang={lang} />
      </Card>
    </>
  );
}
