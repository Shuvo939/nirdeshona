"use client";

import { useState } from "react";

import { Check, ChevronDown } from "@/components/icons";
import type { Job } from "@/lib/help/intent";
import type { Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { MODES, type TutorMode } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

/** Nothing to change about these: a greeting, comfort, a person asked for. */
const QUIET: ReadonlySet<Job> = new Set<Job>(["talk", "care", "person"]);

/** What Disha understood, small above her answer; on the last one a press changes it and asks the same again. */
export function DishaHeard({ locale, job, mode, modes, onChange }: { locale: Locale; job?: Job; mode?: TutorMode; modes: Record<TutorMode, string>; onChange?: (m: TutorMode) => void }) {
  const T = dishaText(locale).heard;
  const [open, setOpen] = useState(false);
  if (job ? QUIET.has(job) : !mode) return null;
  const teaching = mode ?? (job === "explain" ? "explain" : undefined);
  const name = teaching ? modes[teaching] : T.jobs[job as keyof typeof T.jobs];
  if (!name) return null;
  if (!onChange) return <p className="mb-1 px-1 text-xs font-semibold text-muted-foreground">{name}</p>;
  return (
    <div className="relative mb-0.5" data-disha-heard={job ?? mode} onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), setOpen(false))}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} title={T.change} aria-label={`${T.as.replace("{job}", name)}. ${T.change}`} className="inline-flex min-h-9 items-center gap-1 rounded-full px-1 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
        {T.as.replace("{job}", name)} <ChevronDown className={cn("size-3.5 transition", open && "rotate-180")} />
      </button>
      {open && (
        <>
          <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" className="animate-menu-in relative z-20 mb-2 flex flex-wrap gap-1.5 rounded-2xl border border-border bg-card p-2">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                role="menuitemradio"
                aria-checked={m === teaching}
                disabled={m === teaching}
                onClick={() => (setOpen(false), onChange(m))}
                className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-medium", m === teaching ? "bg-muted font-semibold" : "bg-background transition hover:bg-muted")}
              >
                {m === teaching && <Check className="size-4" />} {modes[m]}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
