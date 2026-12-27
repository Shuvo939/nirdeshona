import type { ReactNode } from "react";

import { Crumbs } from "@/components/ui/page-hero";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import type { RunTool } from "@/lib/study/run-rules";
import type { ToolKey } from "@/lib/study/tools";
import { cn, href } from "@/lib/utils";

import { ToolBar } from "./tool-bar";
import { ToolIcon } from "./tool-icon";

export const toolNames = (lang: Locale): Record<ToolKey, string> => {
  const s = getDict(lang).study;
  return { tutor: s.tutor.title, writing: s.writing.title, pdf: s.pdf.title, quiz: s.quizMaker.title, coach: s.coach.title, planner: s.planner.title, practice: s.practice, saved: s.saved, results: s.results };
};

/**
 * The frame of every study tool: a short header (tile, name, the way to the other tools and to the
 * history), so on a phone the work itself starts on the first screen.
 */
export function ToolShell({ lang, tool, title, text, history, keeps = true, wide = true, children }: { lang: Locale; tool: ToolKey; title: string; text: string; /** Whose results the history button lists (signed-in only). */ history?: RunTool; keeps?: boolean; wide?: boolean; children: ReactNode }) {
  const t = getDict(lang);
  return (
    <>
      <section data-page-hero className="border-b border-border bg-card max-sm:mt-2">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:py-6">
          <Crumbs items={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.hub.title, href: href(lang, "/study") }, { label: title }]} className="page-crumbs mb-3 hidden sm:block" />
          <div className="flex items-center gap-3 sm:gap-4">
            <ToolIcon tool={tool} className="sm:size-14" />
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold leading-snug sm:text-[1.75rem]">{title}</h1>
              <p className="mt-0.5 hidden max-w-2xl text-sm leading-relaxed text-muted-foreground sm:block">{text}</p>
            </div>
            <ToolBar lang={lang} tool={tool} names={toolNames(lang)} history={history} keeps={keeps} />
          </div>
        </div>
      </section>
      <div className={cn("mx-auto px-4 pb-10 pt-4 sm:pt-6", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</div>
    </>
  );
}
