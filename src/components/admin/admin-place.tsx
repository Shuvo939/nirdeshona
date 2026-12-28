"use client";

import { ChevronLeft } from "@/components/icons";
import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo } from "react";

import Link from "@/components/ui/link";
import { ScrollToCurrent } from "@/components/ui/scroll-to-current";
import { cn } from "@/lib/utils";

import { activeAdminLink, ADMIN_GROUPS, adminGroupOf, adminGroupsFor, type AdminAccess } from "./admin-sections";

/* Where this page is in the admin menu: the row of the area's pages (phones) and the way back up. */
const Access = createContext<AdminAccess | null>(null);
export const AdminAccessProvider = Access.Provider;

function usePlace() {
  const pathname = usePathname();
  const access = useContext(Access);
  const groups = useMemo(() => (access ? adminGroupsFor(access) : ADMIN_GROUPS), [access]);
  const base = pathname.match(/^\/[a-z]{2}\/admin/)?.[0] ?? "";
  const link = activeAdminLink(groups, base, pathname);
  return { base, pathname, link, group: adminGroupOf(groups, link) };
}

/** Phones and tablets: the pages of this area in one sliding row above the title (computers have them in the menu). */
export function AdminAreaNav() {
  const { base, link, group } = usePlace();
  if (!group || group.links.length < 2) return null;
  return (
    <nav aria-label={group.title} data-area-nav className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 py-0.5 lg:hidden">
      <ScrollToCurrent across watch={link?.href} />
      {group.links.map((l) => {
        const on = l === link;
        return (
          <Link
            key={l.href}
            href={base + l.href}
            aria-current={on ? "page" : undefined}
            className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition active:scale-[0.97]", on ? "bg-foreground text-background" : "bg-card text-foreground/80 shadow-soft hover:bg-muted")}
          >
            <l.icon className="size-3.5" /> {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** On a page inside another one (one post, a new course): back to the list. */
export function AdminBack() {
  const { base, pathname, link } = usePlace();
  if (!link || pathname === base + link.href) return null;
  return (
    <Link href={base + link.href} className="mb-1 inline-flex items-center gap-0.5 text-[13px] font-semibold text-muted-foreground transition hover:text-foreground">
      <ChevronLeft className="-ml-1 size-4" /> {link.label}
    </Link>
  );
}
