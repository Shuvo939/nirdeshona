"use client";

import { useTransition } from "react";

import { matchAgainAction } from "@/app/actions/disha-control";
import { RefreshCw } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { cn } from "@/lib/utils";

/** Compares what Disha knows with the site now, one kind or all of it, and says what was put right. */
export function MatchButton({ kind, label = "Match again", className }: { kind?: string; label?: string; className?: string }) {
  const [busy, start] = useTransition();
  const run = () =>
    start(async () => {
      try {
        const r = await matchAgainAction(kind);
        toast(r.problems.length ? `Could not read: ${r.problems.join(", ")}` : r.fixed ? `${r.fixed} put right` : "Everything was already in step");
      } catch {
        toast("That didn't work. Try again in a minute.");
      }
    });
  return (
    <button type="button" onClick={run} disabled={busy} aria-busy={busy} className={cn("inline-flex items-center gap-1.5 disabled:opacity-60", className)}>
      <RefreshCw className={cn("size-4", busy && "animate-spin")} /> {label}
    </button>
  );
}
