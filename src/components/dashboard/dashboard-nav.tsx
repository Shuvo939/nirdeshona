"use client";

import { Award, Bell, Trophy, Bookmark, ChartNoAxesColumn, GraduationCap, LayoutDashboard, MessageSquare, Repeat, NotebookPen, Trash2, Gem } from "lucide-react";
import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

export type DashboardNavLabels = { overview: string; points: string; courses: string; results: string; certificates: string; saved: string; notifications: string; comments: string; notes: string; trash: string; plan: string; review: string };

/** Tabs for the dashboard and its own pages (sticky, scrolls sideways on phones). */
export function DashboardNav({ base, labels }: { base: string; labels: DashboardNavLabels }) {
  const pathname = usePathname() ?? "";
  const items = [
    { href: base, label: labels.overview, icon: LayoutDashboard },
    { href: `${base}/courses`, label: labels.courses, icon: GraduationCap },
    { href: `${base}/results`, label: labels.results, icon: ChartNoAxesColumn },
    { href: `${base}/certificates`, label: labels.certificates, icon: Award },
    { href: `${base}/points`, label: labels.points, icon: Trophy },
    { href: `${base}/plan`, label: labels.plan, icon: Gem },
    { href: base.replace(/\/dashboard$/, "/study"), label: labels.review, icon: Repeat },
    { href: `${base}/saved`, label: labels.saved, icon: Bookmark },
    { href: `${base}/notes`, label: labels.notes, icon: NotebookPen },
    { href: `${base}/notifications`, label: labels.notifications, icon: Bell },
    { href: `${base}/comments`, label: labels.comments, icon: MessageSquare },
    { href: `${base}/trash`, label: labels.trash, icon: Trash2 },
  ];
  const list = useRef<HTMLUListElement>(null);
  // Bring the current tab into view. (No ref on <Link>: swapping a ref between Links on
  // navigation crashed the client router — "i is not a function" — and showed the error page.)
  useEffect(() => {
    const ul = list.current;
    const on = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (ul && on) ul.scrollTo({ left: on.offsetLeft - (ul.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [pathname]);

  return (
    <nav aria-label={labels.overview} className="sticky top-16 z-20 border-b border-border bg-background/90 backdrop-blur lg:top-[4.5rem] print:hidden">
      <ul ref={list} className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        {items.map((i) => {
          const on = i.href === base ? pathname === base : pathname.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition",
                  on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <i.icon className="size-4" /> {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
