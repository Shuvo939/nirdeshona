"use client";

import { usePathname } from "next/navigation";

import { stripLocale } from "@/components/social/nav";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

/** The topics in the side menu, the open one marked. */
export function TopicLinks({ locale, topics }: { locale: Locale; topics: { slug: string; name: string; n: number }[] }) {
  const at = stripLocale(usePathname()).split("/")[2];
  return (
    <ul className="flex flex-col">
      {topics.map((t) => (
        <li key={t.slug}>
          <Link href={href(locale, `/quotes/${t.slug}`)} aria-current={at === t.slug ? "page" : undefined} className={cn("flex items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-[15px] transition hover:bg-foreground/[0.05]", at === t.slug && "bg-foreground/[0.06] font-semibold")}>
            <span className="min-w-0 truncate">{t.name}</span>
            <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(t.n, locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
