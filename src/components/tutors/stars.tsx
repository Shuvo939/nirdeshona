import { Star } from "@/components/icons";

import { cn } from "@/lib/utils";

/** Five stars, filled to `value` (halves rounded to the nearest half). */
export function Stars({ value, className, label }: { value: number; className?: string; label?: string }) {
  const v = Math.round(value * 2) / 2;
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-0.5 text-warning", className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="relative inline-block size-[1em]">
          <Star aria-hidden className="absolute inset-0 size-full text-foreground/15" fill="currentColor" strokeWidth={0} />
          {v >= i - 0.5 && (
            <span className="absolute inset-0 overflow-hidden" style={{ width: v >= i ? "100%" : "50%" }}>
              <Star aria-hidden className="size-[1em]" fill="currentColor" strokeWidth={0} />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
