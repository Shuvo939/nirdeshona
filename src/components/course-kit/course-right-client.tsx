"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { NewsDot } from "@/components/course/panels";
import { useNewsDot } from "@/components/course/panel-store";
import { openSathi } from "@/components/help/open-sathi";
import { Play } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import { openTool, type ToolId } from "./course-tools";
import { useCourseMe } from "./me";
import { useCourseTalk } from "./talk";

/** Where the learner is in the course, and the way to the next lesson. */
export function RightProgress({ base, first, locale, labels }: { base: string; first: { href: string; title: string }; locale: Locale; labels: { start: string; go: string; done: string; first: string; progress: string } }) {
  const { me } = useCourseMe();
  const path = usePathname();
  const n = (x: number) => formatNumber(x, locale);
  const pct = me?.total ? Math.round((me.done / me.total) * 100) : 0;
  const next = me?.next?.chapter ? { href: `${base}/${me.next.chapter}/${me.next.lesson}`, title: me.next.title } : first;
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold">{labels.progress}</h2>
        <span className="text-sm font-bold tabular-nums">{n(pct)}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={labels.progress} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-success transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">{me ? labels.done.replace("{d}", n(me.done)).replace("{t}", n(me.total)) : labels.first}</p>
      {path !== next.href && (
        <Link href={next.href} className="mt-3 flex min-h-11 items-center gap-2.5 rounded-2xl bg-go px-4 py-2 text-white transition hover:opacity-90 active:scale-[0.98]">
          <Play className="size-[18px] shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs opacity-85">{me?.done ? labels.go : labels.start}</span>
            <span className="block truncate text-sm font-semibold">{next.title}</span>
          </span>
        </Link>
      )}
    </section>
  );
}

export type RightTool = { event: "qa" | "notes" | "news" | "tutor" | ToolId; label: string; icon: ReactNode };

/** The course's tools as tiles, two rows of four. */
export function RightTools({ title, items }: { title: string; items: RightTool[] }) {
  const talk = useCourseTalk();
  const { course } = useCourseMe();
  const dot = useNewsDot(course?.id, course?.newsAt);
  return (
    <section>
      <h2 className="mb-2 px-1 font-bold">{title}</h2>
      <ul className="grid grid-cols-4 gap-1 rounded-3xl bg-card p-2 shadow-soft">
        {items
          .filter((i) => !(i.event === "qa" && talk.old))
          .map((i) => (
            <li key={i.event}>
              <button
                type="button"
                onClick={() => {
                  if (i.event === "tutor") openSathi();
                  else if (i.event === "qa" || i.event === "notes" || i.event === "news") talk.open(i.event);
                  else openTool(i.event);
                }}
                className="flex w-full min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2 text-xs font-semibold transition hover:bg-muted active:scale-95"
              >
                <span className="relative">
                  {i.icon}
                  {i.event === "news" && dot && <NewsDot />}
                </span>
                <span className="max-w-full text-center leading-tight">{i.label}</span>
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
}
