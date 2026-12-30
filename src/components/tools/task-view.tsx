import { ShieldCheck } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { studioText } from "@/lib/i18n/studios";
import { POPULAR, taskPath, tasksOf, type Task } from "@/lib/tools/studios";
import { absoluteUrl, cn, href } from "@/lib/utils";

import { renderTool } from "./registry";
import { STUDIO_LOOK, TASK_ICON } from "./studio-look";
import { TaskChips } from "./task-chips";
import { ToolActions } from "./tool-actions";

/** One task: its name in a slim bar, the studio's other tasks in a row on phones, and the work at once. */
export function TaskView({ locale, task }: { locale: Locale; task: Task }) {
  const d = getDict(locale);
  const T = studioText(locale);
  const own = tasksOf(task.studio);
  const { title, text } = T.tasks[task.id];
  const { icon: Icon, tint } = STUDIO_LOOK[task.studio];
  const more = POPULAR.filter((id) => !id.startsWith(`${task.studio}/`)).slice(0, 4);
  const app = { "@context": "https://schema.org", "@type": "WebApplication", name: title, description: text, url: absoluteUrl(locale, taskPath(task.id)), applicationCategory: "UtilitiesApplication", operatingSystem: "Any", inLanguage: locale, isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "BDT" } };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app).replace(/</g, "\\u003c") }} />
      <header className="mb-3 flex items-center gap-3 sm:mb-4">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", tint)}>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-snug sm:text-xl">{title}</h1>
          <p data-task-says className="text-sm text-muted-foreground max-sm:hidden">{text}</p>
        </div>
        <ToolActions id={task.id} title={title} labels={T.ui} offline={d.ui.offline} />
      </header>
      {own.length > 1 && <TaskChips label={T.studios[task.studio].name} items={own.map((t) => ({ id: t.id, name: T.tasks[t.id].name, href: href(locale, taskPath(t.id)), on: t.id === task.id }))} />}
      <div data-task={task.id}>{renderTool(task.tool, locale, d.tools, task.start)}</div>
      <div className="mt-6 lg:hidden">
        <p className="text-sm leading-relaxed text-muted-foreground sm:hidden">{text}</p>
        <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {T.ui.privacy}
        </p>
        <h2 className="mb-2 mt-5 font-semibold">{T.ui.more}</h2>
        <ul className="grid grid-cols-2 gap-2">
          {more.map((id) => {
            const I = TASK_ICON[id];
            return (
              <li key={id}>
                <Link href={href(locale, taskPath(id))} className="flex h-full min-h-14 items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug shadow-soft">
                  <I className="size-5 shrink-0 text-muted-foreground" /> {T.tasks[id].name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
