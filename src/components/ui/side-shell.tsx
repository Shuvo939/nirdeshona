import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Every page with a sidebar on computers (community, home, articles, dashboard, settings, help, docs):
 * the sidebar is full height at the left edge, from the header to the bottom of the screen, with
 * nothing under it; the page and its own `footer` (layout/side-footer.tsx) live in the column beside
 * it. The site-wide footer steps aside there (globals.css, [data-side-shell]). On phones and tablets
 * the sidebar and this footer are not shown and the page keeps the normal ones.
 */
export function SideShell({ sidebar, label = "Sidebar", footer, children, className }: { sidebar: ReactNode; label?: string; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div data-side-shell className="w-full lg:grid lg:min-h-[calc(100dvh-var(--header-h))] lg:grid-cols-[var(--side-left,17rem)_minmax(0,1fr)]">
      <aside
        aria-label={label}
        className="nd-scroll-thin sticky top-(--header-h) hidden h-[calc(100dvh-var(--header-h)-var(--strip-now,0px))] flex-col gap-4 overflow-y-auto overscroll-contain border-r border-border bg-card px-3 py-4 lg:flex print:hidden"
      >
        {sidebar}
      </aside>
      <div className={cn("flex min-w-0 flex-col", className)}>
        {children}
        {footer}
      </div>
    </div>
  );
}

/**
 * A page beside the sidebar with a right-hand column too: on wide screens that column is full height as
 * well, and the `footer` sits under the middle only. The gaps left of the page, between the two and at the right edge are the same. (A footer the layout gave SideShell steps aside
 * for this one: globals.css, [data-side-right].)
 */
export function SideRight({ right, label = "Related", footer, solid, children, className }: { /** The column is a panel like the left one (courses: the bar under the page then meets it cleanly). */ solid?: boolean; /** Nothing for the column: the page takes the full width, with its footer. */ right: ReactNode | null; label?: string; footer?: ReactNode; children: ReactNode; className?: string }) {
  if (!right)
    return (
      <div data-side-right className="flex min-w-0 flex-1 flex-col">
        {children}
        {footer}
      </div>
    );
  return (
    <div data-side-right className={cn("flex-1 xl:grid xl:min-h-[calc(100dvh-var(--header-h))] xl:grid-cols-[minmax(0,1fr)_var(--side-right,19rem)]", className)}>
      <div className="flex min-w-0 flex-col max-xl:min-h-full">
        {children}
        {footer}
      </div>
      <aside
        aria-label={label}
        data-solid={solid || undefined}
        className={cn("nd-scroll-thin sticky top-(--header-h) hidden h-[calc(100dvh-var(--header-h)-var(--strip-now,0px))] flex-col gap-4 overflow-y-auto overscroll-contain xl:flex print:hidden", solid ? "border-l border-border bg-card px-4 py-5" : "py-6 pr-6")}
      >
        {right}
      </aside>
    </div>
  );
}

/** The page's own column: centred, a comfortable reading width; edge to edge on phones. */
export function SideColumn({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("feed-canvas mx-auto w-full max-w-[48rem] px-4 pb-4 pt-2 sm:pt-6 lg:px-6", className)}>
      <div className="mx-auto w-full min-w-0 max-w-2xl xl:max-w-none">{children}</div>
    </div>
  );
}
