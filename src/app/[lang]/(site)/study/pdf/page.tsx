import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { ToolView } from "@/components/study/kit/tool-view";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { deskData } from "@/lib/study/desk";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/pdf">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.pdf;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/pdf`, languages: { bn: "/bn/study/pdf", en: "/en/study/pdf" } } };
}

export default async function PdfPage({ params, searchParams }: PageProps<"/[lang]/study/pdf">) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.pdf;
  const user = await getSessionUser();
  const data = await deskData("pdf", lang, user?.id ?? null, { run: typeof sp.run === "string" ? sp.run : undefined });
  return (
    <ToolShell lang={lang} tool="pdf" title={L.title} text={L.text} history={user ? "pdf" : undefined} keeps={data.keeps}>
      <ToolView data={data} />
    </ToolShell>
  );
}
