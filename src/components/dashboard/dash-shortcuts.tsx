"use client";

import { Pencil } from "@/components/icons";

import { SHORTCUT_DEST } from "@/components/account/catalog";
import { usePrefs } from "@/components/account/prefs-provider";
import Link from "@/components/ui/link";
import { TINTS } from "@/lib/content/tint";
import { DEFAULT_SHORTCUTS } from "@/lib/prefs/defs";
import { cn } from "@/lib/utils";

/**
 * The member's own shortcuts (Customise → My shortcuts) as tiles. Rendered in the browser: the
 * dashboard footer is the same for everyone, the choice is per account.
 */
export function DashShortcuts({
  locale,
  labels,
  title,
  edit,
  empty,
  variant = "footer",
}: {
  locale: string;
  labels: Record<string, string>;
  title: string;
  edit: string;
  empty: string;
  variant?: "footer" | "card";
}) {
  const { prefs, ready } = usePrefs();
  const keys = ready ? prefs.shortcuts : DEFAULT_SHORTCUTS;
  const editHref = `/${locale}/account?tab=customize#shortcuts`;
  return (
    <section className={cn(variant === "card" && "rounded-3xl bg-card p-4 shadow-soft sm:p-5")}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className={cn("font-bold", variant === "card" ? "text-lg" : "text-[15px]")}>{title}</h2>
        <Link href={editHref} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
          <Pencil className="size-3.5" /> {edit}
        </Link>
      </div>
      {keys.length === 0 ? (
        <p className="rounded-2xl bg-muted/70 p-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {keys.map((k, i) => {
            const d = SHORTCUT_DEST[k];
            return (
              <li key={k}>
                <Link
                  href={`/${locale}${d.to}`}
                  className="flex h-full flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2.5 text-center text-[11.5px] font-semibold leading-tight transition hover:bg-muted active:scale-[0.97]"
                >
                  <span className={cn("grid size-11 place-items-center rounded-2xl", TINTS[i % TINTS.length])}>
                    <d.icon className="size-5" />
                  </span>
                  <span className="line-clamp-2">{labels[k] ?? k}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
