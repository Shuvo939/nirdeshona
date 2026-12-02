import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted", className)} aria-hidden />;
}

/** Page-level placeholder: hero + card grid, matching PageHero and the card layouts. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="relative isolate overflow-hidden">
        <div className="blueprint" aria-hidden>
          <div className="blueprint__wash" />
          <div className="blueprint__grid" />
          <div className="blueprint__fade" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-11">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-6 h-10 w-3/4 max-w-xl" />
          <Skeleton className="mt-4 h-5 w-2/3 max-w-lg" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-3xl border border-border bg-card">
            <Skeleton className="aspect-[16/7] rounded-none" />
            <div className="flex flex-col gap-3 p-5">
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
