import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { PdfTool } from "@/components/study/pdf/pdf-tool";
import { PdfRun } from "@/components/study/pdf/run";
import { getSessionUser } from "@/lib/auth/session";
import { creditsFor } from "@/lib/credits";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { readPrefs } from "@/lib/prefs";
import { getRun } from "@/lib/study/runs";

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
  const [credits, run, prefs] = user ? await Promise.all([creditsFor(user.id), getRun(user.id, typeof sp.run === "string" ? sp.run : undefined, "pdf"), readPrefs(user.id)]) : [null, null, null];
  return (
    <ToolShell lang={lang} tool="pdf" title={L.title} text={L.text} history={user ? "pdf" : undefined} keeps={prefs?.toolHistory ?? true}>
      {run ? (
        <PdfRun key={run.id} lang={lang} run={run} />
      ) : (
        <PdfTool lang={lang} text={L.text} userId={user?.id ?? null} credits={credits && { left: credits.left, renewsAt: credits.renewsAt, costs: { ask: credits.prices.pdf, job: credits.prices.pdfjob, scan: credits.prices.scan } }} />
      )}
    </ToolShell>
  );
}
