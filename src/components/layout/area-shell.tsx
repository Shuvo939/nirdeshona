"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { SideRight, SideShell } from "@/components/ui/side-shell";
import { placeOf, type AreaId } from "@/lib/nav/areas";
import { cn } from "@/lib/utils";

import { activeHref } from "./active-link";
import { GLYPH_TINT, GLYPHS, type LinkItem } from "./desktop-nav";

export type AreaParts = { label: string; left: ReactNode; right: ReactNode; footer: ReactNode };

const pathOf = (p: string | null) => (p ?? "").replace(/^\/(bn|en)(?=\/|$)/, "") || "/";

/**
 * The main site's pages on computers: the area's menu full height at the left, the page beside it, what helps there at the right
 * (lib/nav/areas.ts says which page is where). Phones see only the page. The parts are made on the server (areas.tsx).
 */
export function AreaShell({ areas, children }: { areas: Record<AreaId, AreaParts>; children: ReactNode }) {
  const place = placeOf(pathOf(usePathname()));
  if (!place) return children;
  const a = areas[place.area];
  const page = <div data-area-col className="min-w-0">{children}</div>;
  return (
    <SideShell key={place.area} sidebar={a.left} label={a.label} footer={a.footer}>
      {place.ownRight ? (
        page
      ) : (
        <SideRight right={a.right} footer={a.footer}>
          {page}
        </SideRight>
      )}
    </SideShell>
  );
}

/** A block of the right-hand column that steps aside on the page that shows the same thing. */
export function AreaBlock({ not, children }: { not: string; children: ReactNode }) {
  const p = pathOf(usePathname());
  return p === not || p.startsWith(`${not}/`) ? null : children;
}

/** Links of a sidebar with their icons, the open page marked. `others`: the area's links elsewhere in the bar, so only one is marked. */
export function AreaLinks({ items, others = [], label }: { items: LinkItem[]; others?: { href: string }[]; label: string }) {
  const at = activeHref([...items, ...others], usePathname() ?? "");
  return (
    <nav aria-label={label} className="flex flex-col gap-0.5">
      {items.map((i) => {
        const G = GLYPHS[i.glyph];
        const on = i.href === at;
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]", on && "bg-foreground/[0.06] font-semibold")}>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", GLYPH_TINT[i.glyph])}>
              <G className="size-4" />
            </span>
            <span className="min-w-0 truncate">{i.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
