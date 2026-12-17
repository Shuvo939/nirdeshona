"use client";

import { Sparkles } from "lucide-react";

import { usePrefs } from "@/components/account/prefs-provider";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/**
 * "For me": the member's own class and group from their setup, in one tap. The exam list is the
 * same cached page for everyone, so this chip appears in the browser, only for members with a class.
 */
export function ForMeChip({ locale, levels, label, activeLevel, activeGroup }: { locale: string; levels: { id: string; slug: string }[]; label: string; activeLevel: string | null; activeGroup: string | null }) {
  const { ready, level, group } = usePrefs();
  const mine = ready && level ? levels.find((l) => l.slug === level) : undefined;
  if (!mine) return null;
  const on = activeLevel === mine.id && (activeGroup ?? null) === (group ?? null);
  const q = new URLSearchParams({ level: mine.id, ...(group ? { group } : {}) });
  return (
    <Link
      href={`/${locale}/exams?${q}`}
      aria-current={on ? "page" : undefined}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/20 bg-card hover:text-primary")}
    >
      <Sparkles className="size-4" /> {label}
    </Link>
  );
}
