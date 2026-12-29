"use client";

import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import { Share2, Star } from "@/components/icons";
import { SaveOffline, type OfflineLabels } from "@/components/offline/save-offline";
import type { TaskId } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

import { favourites, markUsed, onPrefs, toggleFavourite } from "./prefs";

const btn = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground sm:size-10";

/** Star, share and keep offline for one task; also remembers it as recently used. */
export function ToolActions({ id, title, labels: L, offline }: { id: TaskId; title: string; labels: { pin: string; unpin: string; share: string; copied: string }; offline: OfflineLabels }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    markUsed(id);
    const load = () => setOn(favourites().includes(id));
    queueMicrotask(load);
    return onPrefs(load);
  }, [id]);
  const pin = on ? L.unpin : L.pin;
  return (
    <div className="-mr-2 flex shrink-0 items-center">
      <button type="button" aria-pressed={on} aria-label={pin} title={pin} onClick={() => toggleFavourite(id)} className={cn(btn, on && "text-amber-500 hover:text-amber-500")}>
        <Star className={cn("size-5", on && "fill-current")} />
      </button>
      <button
        type="button"
        aria-label={L.share}
        title={L.share}
        className={btn}
        onClick={async () => {
          const url = location.href.split("#")[0];
          if (navigator.share && matchMedia("(pointer: coarse)").matches) return void (await navigator.share({ title, url }).catch(() => {}));
          await navigator.clipboard?.writeText(url).then(() => toast(L.copied), () => {});
        }}
      >
        <Share2 className="size-5" />
      </button>
      <span className="max-sm:hidden">
        <SaveOffline title={title} labels={offline} className="size-10" />
      </span>
    </div>
  );
}
