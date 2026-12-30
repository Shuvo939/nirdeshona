import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LetterView } from "@/components/tools/letters/letter-view";
import { TaskView } from "@/components/tools/task-view";
import { ToolsFrame } from "@/components/tools/tools-frame";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { letterText } from "@/lib/i18n/letter-studio";
import { studioText } from "@/lib/i18n/studios";
import { findLetter, letterPath, LETTERS } from "@/lib/tools/letters";
import { readyLetter } from "@/lib/tools/letters/server";
import { findTask, STUDIO_SLUGS, taskPath, tasksOf } from "@/lib/tools/studios";

/** Each ready letter has an address of its own beside the tasks of its studio. */
const letterOf = (studio: string, key: string) => (studio === "letters" ? findLetter(key) : undefined);

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => [...STUDIO_SLUGS.flatMap(tasksOf).filter((t) => findTask(t.studio, t.slug)).map((t) => ({ lang, studio: t.studio, task: t.slug })), ...LETTERS.map((l) => ({ lang, studio: "letters", task: l.key }))]);
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[studio]/[task]">): Promise<Metadata> {
  const { lang, studio, task } = await params;
  const letter = letterOf(studio, task);
  if (isLocale(lang) && letter) {
    const path = letterPath(letter.key);
    const T = letterText(lang);
    // The first words of the letter itself say best what the page holds.
    const description = `${(await readyLetter(letter.key))[lang].body.replace(/\{\w+\}/g, "…").replace(/\s+/g, " ").slice(0, 150)}…`;
    return { title: `${letter[lang]}: ${T.sample}`, description, alternates: { canonical: `/${lang}${path}`, languages: { bn: `/bn${path}`, en: `/en${path}` } } };
  }
  const t = findTask(studio, task);
  if (!isLocale(lang) || !t) return {};
  const { title, text } = studioText(lang).tasks[t.id];
  const path = taskPath(t.id);
  return { title, description: text, alternates: { canonical: `/${lang}${path}`, languages: { bn: `/bn${path}`, en: `/en${path}` } } };
}

export default async function TaskPage({ params }: PageProps<"/[lang]/tools/[studio]/[task]">) {
  const { lang, studio, task } = await params;
  const letter = letterOf(studio, task);
  if (isLocale(lang) && letter)
    return (
      <ToolsFrame locale={lang}>
        <LetterView letter={letter} ready={await readyLetter(letter.key)} locale={lang} />
      </ToolsFrame>
    );
  const t = findTask(studio, task);
  if (!isLocale(lang) || !t) notFound();
  return (
    <ToolsFrame locale={lang}>
      <TaskView locale={lang} task={t} />
    </ToolsFrame>
  );
}
