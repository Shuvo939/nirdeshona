import { cn } from "@/lib/utils";

/** Logo mark: a compass-like guide star on a teal tile (no external asset). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid place-items-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-soft", className)} aria-hidden>
      <svg viewBox="0 0 32 32" className="size-[62%]" fill="none">
        <path d="M16 3.5l3.2 9.3 9.3 3.2-9.3 3.2L16 28.5l-3.2-9.3L3.5 16l9.3-3.2z" fill="currentColor" opacity=".95" />
        <circle cx="16" cy="16" r="2.6" className="fill-accent" />
      </svg>
    </span>
  );
}
