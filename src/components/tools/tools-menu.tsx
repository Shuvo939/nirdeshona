"use client";

import { usePathname } from "next/navigation";

import { LayoutGrid } from "@/components/icons";
import { stripLocale } from "@/components/social/nav";
import Link from "@/components/ui/link";
import type { StudioSlug, TaskId } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

import { STUDIO_LOOK } from "./studio-look";

export type MenuStudio = { slug: StudioSlug; name: string; href: string; tasks: { id: TaskId; name: string; href: string }[] };

/** The tools' own sidebar on computers: every studio, the open one with what it can do under it. */
export function ToolsMenu({ home, homeHref, label, studios }: { home: string; homeHref: string; label: string; studios: MenuStudio[] }) {
  const path = usePathname();
  const [, , studio] = stripLocale(path).split("/");
  const row = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";
  return (
    <nav aria-label={label} className="flex flex-col gap-0.5">
      <Link href={homeHref} aria-current={studio ? undefined : "page"} className={cn(row, !studio && "bg-foreground/[0.06] font-semibold")}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground/[0.06]">
          <LayoutGrid className="size-4" />
        </span>
        {home}
      </Link>
      {studios.map((s) => {
        const { icon: Icon, tint } = STUDIO_LOOK[s.slug];
        const open = s.slug === studio;
        return (
          <div key={s.slug}>
            <Link href={s.href} aria-current={path === s.href ? "page" : undefined} className={cn(row, open && "font-semibold", open && s.tasks.length < 2 && "bg-foreground/[0.06]")}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tint)}>
                <Icon className="size-[18px]" />
              </span>
              {s.name}
            </Link>
            {open && s.tasks.length > 1 && (
              <ul className="mb-1 ml-[1.6rem] flex flex-col border-l border-border pl-3">
                {s.tasks.map((t) => (
                  <li key={t.id}>
                    <Link href={t.href} aria-current={path === t.href ? "page" : undefined} className={cn("block rounded-lg px-2.5 py-1.5 text-sm transition hover:bg-foreground/[0.05]", path === t.href ? "bg-foreground/[0.06] font-semibold" : "text-muted-foreground hover:text-foreground")}>
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
