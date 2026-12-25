"use client";

import { Gauge } from "@/components/icons";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

export type Usage = { limit: number | null; used: number; remaining: number | null; period: "day" | "month" | "total" };

/**
 * How much of a plan feature is left, for the study tools: a thin bar, "3 of 5 left today" and,
 * when it runs out, when it starts again and a link to the plans. `remaining` is the live value
 * the tool got back from its last call (it falls back to the server's figure on load).
 */
export function UsageMeter({ usage, remaining, L, lang, className }: { usage: Usage; remaining: number | null; L: Dict["study"]["usage"]; lang: Locale; className?: string }) {
  const n = (v: number) => formatNumber(v, lang);
  if (usage.limit === null || remaining === null) {
    return (
      <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)} data-usage>
        <Gauge className="size-3.5" /> {L.unlimited}
      </p>
    );
  }
  const limit = Math.max(usage.limit, remaining);
  const used = Math.max(0, limit - remaining);
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const out = remaining === 0;
  const when = usage.period === "month" ? L.month : L.day;
  return (
    <div className={cn("flex flex-col gap-1.5", className)} data-usage>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={cn("inline-flex items-center gap-1.5 font-semibold", out && "text-danger")}>
          <Gauge className="size-3.5" />
          {out ? (usage.period === "month" ? L.outMonth : L.outDay) : L.left.replace("{n}", n(remaining)).replace("{limit}", n(limit)).replace("{when}", when)}
        </span>
        <Link href={`/${lang}/dashboard/plan`} className="shrink-0 font-semibold text-muted-foreground underline-offset-2 hover:underline">
          {L.plan}
        </Link>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} aria-label={L.label}>
        <div className={cn("h-full rounded-full transition-all", out ? "bg-danger" : pct > 80 ? "bg-warning" : "bg-foreground")} style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      {out && <p className="text-xs text-muted-foreground">{usage.period === "month" ? L.resetMonth : L.resetDay}</p>}
    </div>
  );
}
