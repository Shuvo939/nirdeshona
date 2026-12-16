import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MyComments } from "@/components/dashboard/my-comments";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myComments } from "@/lib/community/comments";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCommentsPage({ params }: PageProps<"/[lang]/dashboard/comments">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/comments`);
  const t = getDict(lang);
  const items = await myComments(user.id).catch(() => []);
  return (
    <>
      <PageHero title={t.dashboard.myComments} text={t.dashboard.pages.commentsText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.comments }]} />
      <div className="mx-auto max-w-3xl px-4 pb-8">
        <MyComments items={items} locale={lang} labels={t.dash.comments} />
      </div>
    </>
  );
}
