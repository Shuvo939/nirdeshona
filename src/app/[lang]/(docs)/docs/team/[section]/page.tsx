import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { SectionView } from "@/components/docs/doc-view";
import { getSessionUser } from "@/lib/auth/session";
import { canRead, pagesOf, sectionOf } from "@/lib/docs";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docs/team/[section]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: getDict(isLocale(lang) ? lang : "bn").docs.title,
    robots: { index: false, follow: false },
  };
}

export default async function TeamSectionRoute({
  params,
}: PageProps<"/[lang]/docs/team/[section]">) {
  const { lang, section } = await params;
  const s = sectionOf(section);
  if (!isLocale(lang) || !s?.team) notFound();
  const user = await getSessionUser();
  if (!user)
    redirect(
      `/${lang}/login?next=${encodeURIComponent(`/${lang}/docs/team/${section}`)}`,
    );
  if (!canRead(s, user.role)) notFound();
  return (
    <SectionView locale={lang} id={section} pages={pagesOf(lang, section)} />
  );
}
