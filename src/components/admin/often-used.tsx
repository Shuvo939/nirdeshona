"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { activeAdminLink, adminGroupsFor, adminTint, type AdminAccess } from "./admin-sections";

const KEY = "nd.adminOften";
type Often = Record<string, number>;

function read(): Often {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** Counts the console pages this person opens, on this device only. Older visits fade as new ones come. */
export function useCountVisits(base: string, access: AdminAccess) {
  const pathname = usePathname();
  const groups = useMemo(() => adminGroupsFor(access), [access]);
  const href = activeAdminLink(groups, base, pathname)?.href;
  useEffect(() => {
    if (!href) return;
    const next: Often = {};
    for (const [k, v] of Object.entries(read())) if (typeof v === "number" && v > 0.2) next[k] = v * 0.98;
    next[href] = (next[href] ?? 0) + 1;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, [href]);
}

/** The pages this person opens most, on the dashboard. Nothing until there is a habit to show. */
export function OftenUsed({ base, access }: { base: string; access: AdminAccess }) {
  const [often, setOften] = useState<Often>({});
  useEffect(() => queueMicrotask(() => setOften(read())), []);
  const links = useMemo(
    () =>
      adminGroupsFor(access)
        .flatMap((g) => g.links)
        .filter((l) => l.href && (often[l.href] ?? 0) >= 2)
        .sort((a, b) => often[b.href]! - often[a.href]!)
        .slice(0, 6),
    [access, often],
  );
  if (links.length < 2) return null;
  return (
    <section data-often>
      <h2 className="mb-3 text-xl text-brand-deep">Your pages</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6 [&>*]:min-w-0">
        {links.map((l) => (
          <Link key={l.href} href={base + l.href} className="flex items-center gap-2.5 rounded-2xl bg-card p-3 text-sm font-semibold shadow-soft transition hover:shadow-hover">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", adminTint(l.href))}>
              <l.icon className="size-4" />
            </span>
            <span className="min-w-0 truncate">{l.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
