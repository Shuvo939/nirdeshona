import { LayoutGrid, ShieldCheck } from "@/components/icons";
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
        <ToolActions id={task.id} title={title} labels={T.ui} offline={d.ui.offline} locale={locale} />
      </header>
      {own.length > 1 && <TaskChips label={T.studios[task.studio].name} items={own.map((t) => ({ id: t.id, name: T.tasks[t.id].name, href: href(locale, taskPath(t.id)), on: t.id === task.id }))} />}
      <div data-task={task.id}>{renderTool(task.tool, locale, task.start)}</div>
      {/* Computers: the studio's own tasks at the left, unless the tool has a panel of its own there */}
      <nav data-desk="left" data-desk-spare aria-label={T.studios[task.studio].name} className="max-lg:hidden">
        <p className="flex shrink-0 items-center gap-2.5 border-b border-border p-3 font-bold">
          <span className={cn("grid size-9 place-items-center rounded-xl", tint)}><Icon className="size-5" /></span> {T.studios[task.studio].name}
        </p>
        <ul className="nd-scroll-thin flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-2">
          {own.map((t) => {
            const I = TASK_ICON[t.id];
            return (
              <li key={t.id}>
                <Link href={href(locale, taskPath(t.id))} aria-current={t.id === task.id ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium leading-snug hover:bg-muted aria-[current]:bg-muted aria-[current]:font-semibold">
                  <I className={cn("size-5 shrink-0", t.id !== task.id && "text-muted-foreground")} /> {T.tasks[t.id].name}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href={href(locale, "/tools")} className="flex shrink-0 items-center gap-3 border-t border-border px-5 py-3.5 text-sm font-semibold hover:bg-muted"><LayoutGrid className="size-5 text-muted-foreground" /> {T.home}</Link>
      </nav>
      {/* Phones: under the work. Computers: at the right, unless the tool has a panel of its own there */}
      <aside data-desk="right" data-desk-spare aria-label={T.ui.more} className="mt-6 lg:mt-0 lg:overflow-y-auto lg:p-4 lg:*:shrink-0">
        <p className="text-sm leading-relaxed text-muted-foreground sm:hidden">{text}</p>
        <p className="mt-2 flex items-start gap-2 text-sm lg:order-last lg:mt-4 lg:text-xs lg:leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {T.ui.privacy}
        </p>
        <h2 className="mb-2 mt-5 font-semibold lg:mt-0">{T.ui.more}</h2>
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1">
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
      </aside>
    </>
  );
}
