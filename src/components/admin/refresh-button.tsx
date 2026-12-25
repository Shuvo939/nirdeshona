"use client";

import { RefreshCw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { cn } from "@/lib/utils";

/** Asks the server for the page again (fresh numbers) without reloading the browser. */
export function RefreshButton({ label = "Refresh" }: { label?: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      disabled={busy}
      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-muted/70 disabled:opacity-60"
    >
      <RefreshCw className={cn("size-4", busy && "animate-spin")} /> {label}
    </button>
  );
}
