import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolShell } from "@/components/study/kit/shell";
import { WritingTool } from "@/components/study/writing/writing-tool";
import { getSessionUser } from "@/lib/auth/session";
import { creditsFor } from "@/lib/credits";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { readPrefs } from "@/lib/prefs";
import { getRun } from "@/lib/study/runs";
import { writingProgress } from "@/lib/writing";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/writing">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.writing;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/writing`, languages: { bn: "/bn/study/writing", en: "/en/study/writing" } } };
}

export default async function WritingPage({ params, searchParams }: PageProps<"/[lang]/study/writing">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).study.writing;
  const user = await getSessionUser();
  const id = (await searchParams).run;
  const [credits, run, progress, prefs] = user
    ? await Promise.all([creditsFor(user.id), getRun(user.id, typeof id === "string" ? id : undefined, "writing"), writingProgress(user.id).catch(() => null), readPrefs(user.id)])
    : [null, null, null, null];
  const before = user && run?.parentId ? await getRun(user.id, run.parentId, "writing") : null;

  return (
    <ToolShell lang={lang} tool="writing" title={L.title} text={L.text} history={user ? "writing" : undefined} keeps={prefs?.toolHistory}>
      <WritingTool key={run?.id ?? "new"} L={L} lang={lang} userId={user?.id ?? null} credits={credits && { left: credits.left, renewsAt: credits.renewsAt, cost: credits.prices.writing }} run={run} before={before?.result ?? null} progress={progress} />
    </ToolShell>
  );
}
