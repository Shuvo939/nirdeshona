"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";

import { PhotoText, addText } from "@/components/photo/photo-text";
import { VoiceButton } from "@/components/ui/voice-button";
import type { Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { cn } from "@/lib/utils";

export const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 text-[0.95rem] leading-relaxed outline-none focus:border-foreground";

const never = () => () => {};

/** A box to write in, with the mic and "text from a photo" under it. What they say or photograph is added to what is there. */
export function TextBox({ lang, label, aside, value, onChange, max, rows = 5, placeholder, photo = true, hand, className, id }: { lang: Locale; label: ReactNode; aside?: ReactNode; value: string; onChange: (v: string) => void; max: number; rows?: number; placeholder?: string; photo?: boolean; hand?: boolean; className?: string; id: string }) {
  const T = toolText(lang);
  const before = useRef("");
  // While the page streams in, the server's hidden copy can stand beside the one on screen for a moment: only the living one is named, so an id is never there twice.
  const own = useSyncExternalStore(never, () => id, () => undefined);
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-end justify-between gap-2">
        <label htmlFor={own} className="text-sm font-semibold">
          {label}
        </label>
        {aside}
      </div>
      <textarea id={own} value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} rows={rows} placeholder={placeholder} className={cn(field, "resize-y")} />
      <div className="flex items-center gap-1.5">
        {photo && <PhotoText lang={lang} hand={hand} max={max} onText={(t) => onChange(addText(value, t, max))} />}
        <VoiceButton label={T.voice} className="bg-muted" submit={false} onStart={() => (before.current = value)} onText={(t) => onChange((before.current.trim() ? `${before.current.trimEnd()} ${t}` : t).slice(0, max))} />
      </div>
    </div>
  );
}
