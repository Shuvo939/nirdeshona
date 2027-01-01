"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { ArrowLeft, ArrowRight } from "@/components/icons";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { useWay, type UnitWay } from "./unit-way";

export type DeskItem = { href: string; label: string; icon: ReactNode; exact?: boolean };
export type DeskStep = { prev: string; next: string; labels: { prev: string; next: string; prevShort: string; nextShort: string }; way?: UnitWay };

/**
 * Tablets and computers: the bar that stays at the bottom of the page's column. The course's rooms (home,
 * labs, playground or studio) in the middle; a lesson, chapter page or check adds previous and next at its ends.
 */
export function DeskBar({ label, items, step }: { /** The course's name. */ label: string; items: DeskItem[]; step?: DeskStep }) {
  const path = usePathname();
  const way = useWay(step);
  const go = "inline-flex h-10 min-w-24 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-go px-4 text-sm font-semibold text-white transition hover:opacity-90 active:scale-95";
  return (
    <nav data-bottom-bar data-desk-bar aria-label={label} className="sticky bottom-0 z-30 mt-auto hidden border-t border-border bg-background/95 backdrop-blur-md sm:block print:hidden">
      <div className={cn("mx-auto flex h-[3.75rem] w-full max-w-3xl items-center gap-3 px-4 lg:px-6", step ? "justify-between" : "justify-center")}>
        {step && (
          <Link href={way.prev} title={step.labels.prev} aria-label={step.labels.prev} className={go}>
            <ArrowLeft className="size-4" /> {step.labels.prevShort}
          </Link>
        )}
        <ul className="flex h-full min-w-0 items-stretch">
          {items.map((i) => {
            const on = i.exact ? path === i.href : path.startsWith(i.href);
            return (
              <li key={i.href} className="flex">
                <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex min-w-24 flex-col items-center justify-center gap-0.5 px-3 text-xs transition hover:bg-muted active:bg-muted 2xl:min-w-28", on ? "bg-muted font-bold text-foreground" : "font-semibold text-muted-foreground hover:text-foreground")}>
                  {i.icon}
                  <span className="max-w-full truncate">{i.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {step && (
          <Link href={way.next} title={step.labels.next} aria-label={step.labels.next} className={go}>
            {step.labels.nextShort} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </nav>
  );
}

/** Computers: the course's other pages (challenges, tests, progress) in the header. */
export function HeaderRooms({ items, label }: { items: DeskItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="ml-2 hidden shrink-0 items-center gap-1 lg:flex">
      {items.map((i) => {
        const on = path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} title={i.label} aria-current={on ? "page" : undefined} className={cn("flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition xl:px-3", on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            {i.icon}
            <span className="max-xl:sr-only">{i.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
