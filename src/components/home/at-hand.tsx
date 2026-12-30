"use client";

import { useEffect, useState, type ReactNode } from "react";

import { favourites, onPrefs, recents } from "@/components/tools/prefs";
import { STUDIO_LOOK, TASK_ICON } from "@/components/tools/studio-look";
import Link from "@/components/ui/link";
import type { StudioSlug, TaskId } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

/**
 * Home's right column: what this person reaches for. Fixed places first (their notes, one more by who they are), then the
 * tools they starred or used last on this device, and until there are some, what people like them use most.
 */
export function AtHand({ fixed, names, start, base, title, all }: { fixed: { href: string; label: string; icon: ReactNode; tint: string }[]; names: Record<TaskId, string>; /** The first tools for someone who has used none yet. */ start: TaskId[]; base: string; title: string; all: { href: string; label: string } }) {
  const [own, setOwn] = useState<TaskId[]>([]);
  useEffect(() => {
    const load = () => setOwn([...new Set([...favourites(), ...recents()])]);
    queueMicrotask(load);
    return onPrefs(load);
  }, []);
  const tasks = [...new Set([...own, ...start])].slice(0, 6 - fixed.length);
  const tile = "flex h-full flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center text-xs font-semibold leading-snug transition hover:bg-foreground/[0.05]";
  const face = "grid size-10 shrink-0 place-items-center rounded-xl [&>svg]:size-5";
  return (
    <section className="rounded-2xl bg-card p-4 shadow-soft" data-at-hand>
      <h2 className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">
        {title}
        <Link href={all.href} className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline">
          {all.label}
        </Link>
      </h2>
      <ul className="-mx-1.5 grid grid-cols-3 gap-0.5">
        {fixed.map((f) => (
          <li key={f.href}>
            <Link href={f.href} className={tile}>
              <span className={cn(face, f.tint)}>{f.icon}</span>
              <span className="line-clamp-2">{f.label}</span>
            </Link>
          </li>
        ))}
        {tasks.map((id) => {
          const Ico = TASK_ICON[id];
          return (
            <li key={id}>
              <Link href={`${base}/tools/${id}`} className={tile}>
                <span className={cn(face, STUDIO_LOOK[id.split("/")[0] as StudioSlug].tint)}>
                  <Ico />
                </span>
                <span className="line-clamp-2">{names[id]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
