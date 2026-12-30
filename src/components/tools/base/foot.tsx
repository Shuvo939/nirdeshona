import type { ReactNode } from "react";

/** Phones: a studio's own bar at the bottom, in the place of the site's: what matters now at the left, one button at the right. */
export function StudioFoot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:h-16 lg:hidden" />
      <nav data-studio-bar aria-label={label} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_auto] border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {children}
      </nav>
    </>
  );
}
export const footBtn = "flex h-15 min-w-28 flex-col items-center justify-center gap-0.5 bg-primary px-6 text-xs font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground";
