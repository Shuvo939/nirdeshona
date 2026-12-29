"use client";

import { toast } from "@/components/community/toast";
import { BadgeCheck, CircleHelp } from "@/components/icons";
import { cn } from "@/lib/utils";

import type { QuoteLabels, QuoteView } from "./quote-item";

/** On cards: a small mark beside the name that explains itself when tapped. */
export function SourceMark({ q, labels: L, dark }: { q: Pick<QuoteView, "sourceState">; labels: QuoteLabels; dark?: boolean }) {
  const sure = q.sourceState === "checked";
  const Icon = sure ? BadgeCheck : CircleHelp;
  return (
    <button type="button" onClick={() => toast(sure ? L.checkedText : L.unsureText, 6000)} aria-label={sure ? L.checked : L.unsure} title={sure ? L.checked : L.unsure} data-source-mark={q.sourceState} className="relative ml-1.5 inline-grid size-5 place-items-center align-[-0.25em] after:absolute after:-inset-3">
      <Icon className={cn("size-4", sure ? (dark ? "text-emerald-300" : "text-success") : dark ? "text-white/60" : "text-muted-foreground")} />
    </button>
  );
}

/** Where a quote comes from and how sure that is. An unsure one always says so in words. */
export function SourceLine({ q, labels: L, dark, full, bare }: { q: Pick<QuoteView, "source" | "sourceState">; labels: QuoteLabels; dark?: boolean; /** Cards: how sure it is stands as a mark beside the name (SourceMark). */ bare?: boolean; /** The quote's own page: the whole source, and "checked" in words. */ full?: boolean }) {
  const sure = q.sourceState === "checked";
  if (bare && !q.source) return null;
  return (
    <span className={cn("block text-xs", full && "sm:text-sm", dark ? "text-white/65" : "text-muted-foreground")} data-source-state={q.sourceState}>
      {q.source && <span className={cn(full ? "block" : "line-clamp-2")}>{q.source}</span>}
      {bare ? null : sure ? (
        <span className="mt-0.5 inline-flex items-center gap-1" title={L.checkedText}>
          <BadgeCheck className={cn("size-3.5 shrink-0", dark ? "text-emerald-300" : "text-success")} aria-hidden /> {L.checked}
        </span>
      ) : (
        <span className="mt-0.5 inline-flex items-center gap-1" title={L.unsureText}>
          <CircleHelp className="size-3.5 shrink-0" aria-hidden /> {L.unsure}
        </span>
      )}
      {full && <span className="mt-1 block text-xs">{sure ? L.checkedText : L.unsureText}</span>}
    </span>
  );
}
