import { BadgeCheck, CircleHelp } from "@/components/icons";
import { cn } from "@/lib/utils";

import type { QuoteLabels, QuoteView } from "./quote-item";

/** Where a quote comes from and how sure that is. An unsure one always says so in words. */
export function SourceLine({ q, labels: L, dark, full }: { q: Pick<QuoteView, "source" | "sourceState">; labels: QuoteLabels; dark?: boolean; /** The quote's own page: the whole source, and "checked" in words. */ full?: boolean }) {
  const sure = q.sourceState === "checked";
  return (
    <span className={cn("block text-xs", full && "sm:text-sm", dark ? "text-white/65" : "text-muted-foreground")} data-source-state={q.sourceState}>
      {q.source && <span className={cn(full ? "block" : "line-clamp-2")}>{q.source}</span>}
      {sure ? (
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
