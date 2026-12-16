"use client";

import { usePathname } from "next/navigation";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/** Laptops: the main places of the site, next to "Dashboard" in its header. */
export function DashTopLinks({ locale, items }: { locale: string; items: { to: string; label: string }[] }) {
  const path = (usePathname() ?? "").replace(/^\/(bn|en)(?=\/|$)/, "");
  return (
    <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 lg:flex">
      {items.map((i) => {
        const on = i.to ? path.startsWith(i.to) : path === "" || path === "/me";
        return (
          <Link
            key={i.to}
            href={`/${locale}${i.to}`}
            className={cn("rounded-full px-3.5 py-2 text-sm font-semibold transition", on ? "bg-muted text-foreground" : "text-foreground/70 hover:bg-muted hover:text-foreground")}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
