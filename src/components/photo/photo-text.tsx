"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { Camera } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import { photoText } from "@/lib/i18n/photo";
import { cn } from "@/lib/utils";

const PhotoDialog = dynamic(() => import("./photo-dialog").then((m) => m.PhotoDialog), { ssr: false });

/**
 * "Text from a photo or PDF", beside any box people type in: photograph the page or choose a PDF, check what was read, and
 * it is put in the box. Print is read, and a PDF opened, on their own device for free; handwriting by AI, for credits,
 * if they ask. `ai={false}` where AI must stay out (an exam answer).
 */
export function PhotoText({ lang, onText, ai = true, hand = false, compact = false, max, className }: { lang: Locale; onText: (text: string) => void; ai?: boolean; /** Starts on "Handwriting". */ hand?: boolean; /** Only the icon. */ compact?: boolean; /** Room in the box: a long PDF is read no further. */ max?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const T = photoText(lang);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={T.title}
        aria-label={compact ? T.title : undefined}
        data-photo-text
        className={cn(compact ? "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" : "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-xs font-semibold hover:bg-border/70", className)}
      >
        <Camera className={compact ? "size-[18px]" : "size-4"} />
        {!compact && T.button}
      </button>
      {open && <PhotoDialog lang={lang} ai={ai} hand={hand && ai} onClose={() => setOpen(false)} max={max} onText={(t) => (setOpen(false), onText(t))} />}
    </>
  );
}

/** What was in the box, then the new text on its own line, within the box's limit. */
export const addText = (before: string, more: string, max: number) => (before.trim() ? `${before.trimEnd()}\n${more}` : more).slice(0, max);
