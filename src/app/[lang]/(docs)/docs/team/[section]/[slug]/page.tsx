import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { readDoc } from "@/lib/docs/server";
import { DocView } from "@/components/docs/doc-view";
import { getSessionUser } from "@/lib/auth/session";
import { canRead, getDoc, neighbours, sectionOf } from "@/lib/docs";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// Team docs are served only after the server has checked the reader's role.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docs/team/[section]/[slug]">): Promise<Metadata> {
  const { lang, section, slug } = await params;
  if (!isLocale(lang)) return {};
  const d = getDoc(lang, section, slug);
  return {
    title: d
      ? `${d.page.title} · ${getDict(lang).docs.title}`
      : getDict(lang).docs.title,
    robots: { index: false, follow: false },
  };
}

export default async function TeamDocRoute({
  params,
}: PageProps<"/[lang]/docs/team/[section]/[slug]">) {
  const { lang, section, slug } = await params;
  const s = sectionOf(section);
  if (!isLocale(lang) || !s?.team) notFound();
  const user = await getSessionUser();
  if (!user)
    redirect(
      `/${lang}/login?next=${encodeURIComponent(`/${lang}/docs/team/${section}/${slug}`)}`,
    );
  if (!canRead(s, user.role)) notFound();
  const d = getDoc(lang, section, slug);
  if (!d) notFound();
  const { prev, next } = neighbours(lang, d.page, user.role);
  return (
    <DocView
      locale={lang}
      page={await readDoc(d.page)}
      fallback={d.fallback}
      prev={prev}
      next={next}
    />
  );
}
