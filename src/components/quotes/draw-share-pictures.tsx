"use client";

import { useEffect, useRef, useState } from "react";

import { keepSharePictures } from "@/app/actions/quotes";
import type { MissingPicture } from "@/lib/quotes/share-picture";

import { PICTURE_COLORS, quotePicture, type PictureColor } from "./quote-image";

const NOTE = { bn: "প্রচলিত, উৎস নিশ্চিত নয়", en: "Widely repeated, source not certain" };

/** One by one, quietly: draw, upload to R2, then say which quote each belongs to. Stops at the first refusal. */
export function DrawSharePictures({ items, show }: { items: MissingPicture[]; show?: boolean }) {
  const [done, setDone] = useState(0);
  const [stopped, setStopped] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const kept: { id: string; key: string; mark: string }[] = [];
      const colors = Object.keys(PICTURE_COLORS) as PictureColor[];
      for (const q of items) {
        // The same quote always gets the same colour; neighbours in a feed differ.
        const color = colors[parseInt(q.id.slice(0, 4), 16) % colors.length];
        const blob = await quotePicture({ ...q, note: q.unsure ? NOTE[q.locale === "en" ? "en" : "bn"] : null }, { design: "grid", size: "wide", color, font: "hind" }, "image/jpeg").catch(() => null);
        if (!blob) break;
        const form = new FormData();
        form.set("file", new File([blob], "quote.jpg", { type: "image/jpeg" }));
        form.set("folder", "quotes");
        form.set("width", "1200");
        form.set("height", "630");
        const r = await fetch("/api/upload", { method: "POST", body: form }).catch(() => null);
        const key = r?.ok ? ((await r.json().catch(() => null)) as { key?: string } | null)?.key : null;
        if (!key) break;
        kept.push({ id: q.id, key, mark: q.mark });
        setDone((n) => n + 1);
        await new Promise((w) => setTimeout(w, 700));
      }
      const saved = kept.length ? await keepSharePictures(kept).catch(() => null) : null;
      if ((saved?.kept ?? 0) < items.length) setStopped(true);
    })();
  }, [items]);
  return show ? (
    <p className="mb-4 text-sm text-muted-foreground" data-share-pictures={done}>
      Pictures for shared links: {done} of {items.length} drawn{stopped ? ". The rest will be tried the next time this page opens." : done === items.length ? "." : "… keep this page open."}
    </p>
  ) : null;
}
