import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { WritingDesk } from "@/components/study/writing/desk";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { deskData } from "@/lib/study/desk";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/writing">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.writing;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/writing`, languages: { bn: "/bn/study/writing", en: "/en/study/writing" } } };
}

export default async function WritingPage({ params, searchParams }: PageProps<"/[lang]/study/writing">) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.writing;
  const user = await getSessionUser();
  const data = await deskData("writing", lang, user?.id ?? null, { run: typeof sp.run === "string" ? sp.run : undefined });
  return (
    <ToolShell lang={lang} tool="writing" title={L.title} text={L.text} history={user ? "writing" : undefined} keeps={data.keeps}>
      <WritingDesk data={data} />
    </ToolShell>
  );
}
