"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export function CopyButton({ text, labels, className }: { text: string; labels: { copy: string; copied: string }; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
      aria-label={done ? labels.copied : labels.copy}
      title={labels.copy}
      className={cn("grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-primary", done && "text-success", className)}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  );
}
