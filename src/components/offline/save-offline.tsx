"use client";

import { CloudCheck, CloudDownload, Loader2 } from "@/components/icons";
import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import { isOffline, offlineSupported, removeOffline, saveOffline } from "@/lib/offline";
import { cn } from "@/lib/utils";

export type OfflineLabels = { save: string; saving: string; saved: string; remove: string; removed: string; failed: string; unsupported: string };

/** Cloud button beside "Aa": keep this page on the device for reading without internet; tap again to remove. */
export function SaveOffline({ title, labels, className }: { title: string; labels: OfflineLabels; className?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "none">("idle");

  useEffect(() => {
    if (!offlineSupported()) return void queueMicrotask(() => setState("none"));
    isOffline(location.pathname).then((on) => on && setState("saved"), () => {});
  }, []);

  if (state === "none") return null;
  const saved = state === "saved";
  const label = state === "busy" ? labels.saving : saved ? labels.remove : labels.save;

  return (
    <button
      type="button"
      disabled={state === "busy"}
      title={saved ? labels.saved : labels.save}
      aria-label={label}
      aria-pressed={saved}
      onClick={async () => {
        const was = saved;
        setState("busy");
        try {
          if (was) {
            await removeOffline(location.pathname);
            setState("idle");
            toast(labels.removed);
          } else {
            await saveOffline(title);
            setState("saved");
            toast(labels.saved, 3200);
          }
        } catch {
          setState(was ? "saved" : "idle");
          toast(labels.failed, 3600);
        }
      }}
      className={cn("inline-flex size-9 items-center justify-center rounded-full transition hover:bg-muted", saved ? "text-success" : "text-muted-foreground hover:text-foreground", className)}
    >
      {state === "busy" ? <Loader2 className="size-[18px] animate-spin" /> : saved ? <CloudCheck className="size-[18px]" /> : <CloudDownload className="size-[18px]" />}
    </button>
  );
}
