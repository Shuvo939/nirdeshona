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
    <div data-side-shell className="w-full lg:grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside
        aria-label={label}
        className="nd-scroll-thin sticky top-[4.5rem] hidden h-[calc(100dvh-4.5rem)] flex-col gap-4 overflow-y-auto overscroll-contain border-r border-border bg-card px-3 py-4 lg:flex print:hidden"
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

/** The page column with an optional right-hand rail on wide screens. */
export function SideColumns({ right, children, className }: { right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "feed-canvas mx-auto grid w-full items-start gap-6 px-4 pb-4 pt-2 sm:pt-6 lg:px-6",
        right ? "max-w-[43.5rem] xl:max-w-[66rem] xl:grid-cols-[minmax(0,1fr)_19rem]" : "max-w-[48rem]",
        className,
      )}
    >
      <div className="mx-auto w-full min-w-0 max-w-2xl xl:max-w-none">{children}</div>
      {right && (
        <aside aria-label="Related" className="nd-scroll-thin sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2 xl:flex">
          {right}
        </aside>
      )}
    </div>
  );
}
