import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolsHome } from "@/components/tools/home";
import { ToolsFrame } from "@/components/tools/tools-frame";
import { isLocale } from "@/lib/i18n/config";
import { studioText } from "@/lib/i18n/studios";
import { letterPath, LETTERS } from "@/lib/tools/letters";
import { POPULAR, STUDIO_SLUGS, studioHref, taskPath, TASKS } from "@/lib/tools/studios";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/tools">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const T = studioText(lang);
  return { title: T.title, description: T.text, alternates: { canonical: `/${lang}/tools`, languages: { bn: "/bn/tools", en: "/en/tools" } } };
}

export default async function ToolsHomePage({ params }: PageProps<"/[lang]/tools">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const T = studioText(lang);
  const other = studioText(lang === "bn" ? "en" : "bn");
  // Both languages' names can be searched on either side.
  const tasks = TASKS.map((t) => ({ id: t.id, studio: t.studio, takes: t.takes, label: T.tasks[t.id].name, name: `${T.tasks[t.id].name} ${other.tasks[t.id].name}`, text: T.tasks[t.id].text, words: t.words, href: href(lang, taskPath(t.id)) }));
  const letters = LETTERS.map((l) => ({ key: l.key, of: "letters/write" as const, label: l[lang], name: `${l.bn} ${l.en}`, text: "", words: l.words, href: href(lang, letterPath(l.key)) }));
  const studios = STUDIO_SLUGS.map((slug) => ({ slug, ...T.studios[slug], href: studioHref(lang, slug) }));
  return (
    <ToolsFrame locale={lang}>
      <h1 className="sr-only">{T.title}</h1>
      <ToolsHome locale={lang} tasks={tasks} extra={letters} studios={studios} popular={POPULAR} pdfTalk={href(lang, "/study/pdf")} labels={T.ui} />
    </ToolsFrame>
  );
}
