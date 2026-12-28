import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { PlannerDesk } from "@/components/study/planner/desk";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { deskData } from "@/lib/study/desk";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/planner">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.planner;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/planner`, languages: { bn: "/bn/study/planner", en: "/en/study/planner" } } };
}

export default async function StudyPlannerPage({ params, searchParams }: PageProps<"/[lang]/study/planner">) {
  const [{ lang }, sp] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.planner;
  const user = await getSessionUser();
  const data = await deskData("planner", lang, user?.id ?? null, { d: typeof sp.d === "string" ? sp.d : undefined });
  return (
    <ToolShell lang={lang} tool="planner" title={L.title} text={L.text}>
      <PlannerDesk data={data} />
    </ToolShell>
  );
}
