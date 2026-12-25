"use client";

import { FileDown } from "@/components/icons";

/** Opens the browser's print dialog ("Save as PDF" on every phone and computer). */
export function PrintButton({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={className ?? "inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold print:hidden"}
    >
      <FileDown className="size-4" /> {label}
    </button>
  );
}
