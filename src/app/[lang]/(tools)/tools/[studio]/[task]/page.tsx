import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TaskView } from "@/components/tools/task-view";
import { ToolsFrame } from "@/components/tools/tools-frame";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { studioText } from "@/lib/i18n/studios";
import { findTask, taskPath, TASKS } from "@/lib/tools/studios";
import { absoluteUrl } from "@/lib/utils";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => TASKS.map((t) => ({ lang, studio: t.studio, task: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[studio]/[task]">): Promise<Metadata> {
  const { lang, studio, task } = await params;
  const t = findTask(studio, task);
  if (!isLocale(lang) || !t) return {};
  const { title, text } = studioText(lang).tasks[t.id];
  const path = taskPath(t.id);
  return { title, description: text, alternates: { canonical: `/${lang}${path}`, languages: { bn: `/bn${path}`, en: `/en${path}` } } };
}

export default async function TaskPage({ params }: PageProps<"/[lang]/tools/[studio]/[task]">) {
  const { lang, studio, task } = await params;
  const t = findTask(studio, task);
  if (!isLocale(lang) || !t) notFound();
  const { title, text } = studioText(lang).tasks[t.id];
  const app = { "@context": "https://schema.org", "@type": "WebApplication", name: title, description: text, url: absoluteUrl(lang, taskPath(t.id)), applicationCategory: "UtilitiesApplication", operatingSystem: "Any", inLanguage: lang, isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "BDT" } };
  return (
    <ToolsFrame locale={lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app).replace(/</g, "\\u003c") }} />
      <TaskView locale={lang} task={t} />
    </ToolsFrame>
  );
}
