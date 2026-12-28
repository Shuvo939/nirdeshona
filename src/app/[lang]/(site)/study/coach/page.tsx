import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { ToolView } from "@/components/study/kit/tool-view";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { deskData } from "@/lib/study/desk";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/coach">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.coach;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/coach`, languages: { bn: "/bn/study/coach", en: "/en/study/coach" } } };
}

export default async function CoachPage({ params }: PageProps<"/[lang]/study/coach">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.coach;
  const user = await getSessionUser();
  const data = await deskData("coach", lang, user?.id ?? null);
  return (
    <ToolShell lang={lang} tool="coach" title={L.title} text={L.text}>
      <ToolView data={data} />
    </ToolShell>
  );
}
