"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";

/** To the packs and plans, remembering the page to come back to. */
export function GetCredits({ lang, to = "packs", className, children }: { lang: Locale; to?: "packs" | "plans"; className?: string; children: ReactNode }) {
  const here = usePathname();
  return (
    <Link href={`/${lang}/pricing?back=${encodeURIComponent(here)}${to === "packs" ? "#packs" : ""}`} className={className}>
      {children}
    </Link>
  );
}
