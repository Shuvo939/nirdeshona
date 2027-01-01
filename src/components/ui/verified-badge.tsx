import { cn } from "@/lib/utils";

/** The tick after a verified member's name (like Facebook's), instead of a text label: a solid seal, as it has to be read at the height of a letter. */
export function VerifiedBadge({ label, className }: { label: string; className?: string }) {
  return (
    <svg role="img" aria-label={label} viewBox="0 0 24 24" className={cn("inline-block shrink-0 align-[-0.1em]", className)}>
      <title>{label}</title>
      <path className="fill-verified" d="M12 1.2l2.9 2.1 3.5-.1 1 3.4 2.9 2-1.2 3.4 1.2 3.4-2.9 2-1 3.4-3.5-.1-2.9 2.1-2.9-2.1-3.5.1-1-3.4-2.9-2L2.9 12 1.7 8.6l2.9-2 1-3.4 3.5.1z" strokeLinejoin="round" stroke="var(--verified)" strokeWidth="1.6" />
      <path d="m7.6 12.3 3 3 5.8-6.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
