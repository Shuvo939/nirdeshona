import { BadgeCheck } from "@/components/icons";

import { cn } from "@/lib/utils";

/** The small tick after a verified member's name (like Facebook's), instead of a text label. */
export function VerifiedBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex shrink-0 align-middle", className)}>
      <BadgeCheck aria-hidden className="size-full fill-verified text-white dark:text-background" strokeWidth={2.25} />
    </span>
  );
}
