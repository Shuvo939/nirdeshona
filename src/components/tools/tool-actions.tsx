"use client";

import { Share2, Star } from "@/components/icons";
import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import { SaveOffline, type OfflineLabels } from "@/components/offline/save-offline";
import { cn } from "@/lib/utils";

import { favourites, markUsed, onPrefs, toggleFavourite } from "./prefs";

/** Star, share and save-offline for one tool page; also remembers the tool as recently used. */
export function ToolActions({ slug, title, labels, offline }: { slug: string; title: string; labels: { pin: string; unpin: string; share: string; copied: string }; offline: OfflineLabels }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    markUsed(slug);
    const load = () => setOn(favourites().includes(slug));
    queueMicrotask(load);
    return onPrefs(load);
  }, [slug]);

  const btn = "inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-soft transition hover:bg-muted";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={on} onClick={() => toggleFavourite(slug)} className={cn(btn, on && "text-amber-600")}>
        <Star className={cn("size-4", on && "fill-current")} /> {on ? labels.unpin : labels.pin}
      </button>
      <button
        type="button"
        className={btn}
        onClick={async () => {
          const url = location.href.split("#")[0];
          if (navigator.share && matchMedia("(pointer: coarse)").matches) {
            await navigator.share({ title, url }).catch(() => {});
            return;
          }
          await navigator.clipboard?.writeText(url).then(() => toast(labels.copied), () => {});
        }}
      >
        <Share2 className="size-4" /> {labels.share}
      </button>
      <span className="rounded-full bg-card shadow-soft">
        <SaveOffline title={title} labels={offline} className="size-10" />
      </span>
    </div>
  );
}
