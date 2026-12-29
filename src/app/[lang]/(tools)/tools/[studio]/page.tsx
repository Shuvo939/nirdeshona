import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArrowRight } from "@/components/icons";
import { STUDIO_LOOK, TASK_ICON } from "@/components/tools/studio-look";
import { TaskView } from "@/components/tools/task-view";
import { ToolsFrame } from "@/components/tools/tools-frame";
import Link from "@/components/ui/link";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { studioText } from "@/lib/i18n/studios";
import { isStudio, STUDIO_SLUGS, studioPath, taskPath, tasksOf } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => STUDIO_SLUGS.map((studio) => ({ lang, studio })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[studio]">): Promise<Metadata> {
  const { lang, studio } = await params;
  if (!isLocale(lang) || !isStudio(studio)) return {};
  const T = studioText(lang);
  const own = tasksOf(studio);
  // A studio with one task shows that task, whose own address is the real one.
  const path = own.length === 1 ? taskPath(own[0].id) : studioPath(studio);
  const { name, text } = T.studios[studio];
  return { title: `${name}: ${text}`, description: own.map((t) => T.tasks[t.id].text).join(" "), alternates: { canonical: `/${lang}${path}`, languages: { bn: `/bn${path}`, en: `/en${path}` } } };
}

/** A studio: what can be done in it. */
export default async function StudioPage({ params }: PageProps<"/[lang]/tools/[studio]">) {
  const { lang, studio } = await params;
  if (!isLocale(lang) || !isStudio(studio)) notFound();
  const T = studioText(lang);
  const own = tasksOf(studio);
  const { icon: Icon, tint } = STUDIO_LOOK[studio];
  return (
    <ToolsFrame locale={lang}>
      {own.length === 1 ? (
        <TaskView locale={lang} task={own[0]} />
      ) : (
        <>
          <header className="mb-4 flex items-center gap-3">
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", tint)}>
              <Icon className="size-7" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold sm:text-2xl">{T.studios[studio].name}</h1>
              <p className="text-sm text-muted-foreground">{T.studios[studio].text}</p>
            </div>
          </header>
          <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {own.map((t) => {
              const I = TASK_ICON[t.id];
              return (
                <li key={t.id}>
                  <Link href={href(lang, taskPath(t.id))} className="flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft transition hover:shadow-hover sm:p-4">
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl", tint)}>
                      <I className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{T.tasks[t.id].name}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{T.tasks[t.id].text}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </ToolsFrame>
  );
}
