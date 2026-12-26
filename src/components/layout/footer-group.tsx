"use client";

import { ChevronDown } from "@/components/icons";
import { useId, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/**
 * One footer link column. Phones: a collapsed row that opens on tap, so the footer stays short;
 * laptops: always open. The links are in the HTML either way (crawlers and screen readers see them).
 */
export function FooterGroup({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <nav aria-label={title} className="border-b border-border lg:border-0">
      <h2 className="text-[0.95rem] font-semibold text-foreground/90 lg:text-[11px] lg:font-bold lg:uppercase lg:tracking-[0.2em] lg:text-muted-foreground">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-4 text-left lg:pointer-events-none lg:mb-1 lg:py-0">
          {title}
          <ChevronDown className={cn("size-4 transition lg:hidden", open && "rotate-180")} />
        </button>
      </h2>
      <ul id={id} className={cn("grid-cols-2 gap-x-4 pb-4 lg:mt-3 lg:flex lg:flex-col lg:pb-0", open ? "grid" : "hidden")}>
        {links.map((n) => (
          <li key={`${n.href} ${n.label}`}>
            <Link href={n.href} className="inline-flex min-h-9 items-center text-[0.95rem] text-foreground/70 transition hover:text-foreground">
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
