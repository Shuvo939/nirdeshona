"use client";

import { openSathi } from "@/components/help/open-sathi";
import { cn } from "@/lib/utils";

import { TutorIcon } from "./course-icons";

/** A button that opens Disha; it knows the lesson from the page. */
export function TutorButton({ label, className, labelClass }: { label: string; className?: string; labelClass?: string }) {
  return (
    <button type="button" onClick={() => openSathi()} aria-label={label} title={label} className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition active:scale-95", className)}>
      <TutorIcon className="size-[18px]" /> <span className={labelClass}>{label}</span>
    </button>
  );
}
