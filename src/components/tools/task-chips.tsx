"use client";

import { useEffect, useRef } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/** Phones: the other tasks of the open studio, the open one scrolled into sight. */
export function TaskChips({ label, items }: { label: string; items: { id: string; name: string; href: string; on: boolean }[] }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, []);
  return (
    <nav ref={row} aria-label={label} className="no-scrollbar relative -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-0.5 lg:hidden">
      {items.map((t) => (
        <Link key={t.id} href={t.href} aria-current={t.on ? "page" : undefined} className={cn("inline-flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition", t.on ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted")}>
          {t.name}
        </Link>
      ))}
    </nav>
  );
}
