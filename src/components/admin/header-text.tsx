"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** The line of help under a page's title: a long one shows its first two lines until asked for. */
export function HeaderText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 150;
  return (
    <div className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
      <p className={cn(long && !open && "line-clamp-2")}>{text}</p>
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-ml-1 min-h-7 rounded-md px-1 text-xs font-semibold text-foreground hover:underline">
          {open ? "Less" : "How it works"}
        </button>
      )}
    </div>
  );
}
