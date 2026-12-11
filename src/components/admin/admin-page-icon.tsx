"use client";

import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { activeAdminLink, adminTint, ADMIN_GROUPS } from "./admin-sections";

/** The current admin page's sidebar icon, in its tint: the badge beside every admin page title. */
export function AdminPageIcon() {
  const pathname = usePathname();
  const base = pathname.match(/^\/[a-z]{2}\/admin/)?.[0] ?? "";
  const link = activeAdminLink(ADMIN_GROUPS, base, pathname);
  if (!link) return null;
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center self-start rounded-xl sm:size-12 sm:self-center sm:rounded-2xl", adminTint(link.href))}>
      <link.icon className="size-5 sm:size-6" />
    </span>
  );
}
