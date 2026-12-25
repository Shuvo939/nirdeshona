"use client";

import { ChevronUp } from "@/components/icons";

/** Smooth scroll to the top without adding "#main" to the address. */
export function BackToTop({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        (document.getElementById("main") as HTMLElement | null)?.focus({ preventScroll: true });
      }}
      className={className}
    >
      <ChevronUp className="size-5" />
    </button>
  );
}
