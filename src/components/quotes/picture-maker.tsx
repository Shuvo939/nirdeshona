"use client";

import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Check, Download, Loader2, Share2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { quoteSignal } from "./signals";
import { downloadBlob, drawQuote, PICTURE_COLORS, PICTURE_DESIGNS, PICTURE_FONTS, PICTURE_SIZES, type PictureColor, type PictureLook, type PictureSize } from "./quote-image";
import type { QuoteLabels, QuoteView } from "./quote-item";

const KEEP = "nd:quote-picture";
const SIZES: Exclude<PictureSize, "wide">[] = ["post", "story", "square"];

/** The look the reader used last time on this device. */
function lastLook(): PictureLook {
  const look: PictureLook = { design: "grid", size: "post", color: document.documentElement.classList.contains("dark") ? "ink" : "paper", font: "hind" };
  try {
    const s = JSON.parse(localStorage.getItem(KEEP) ?? "{}") as Partial<PictureLook>;
    if (PICTURE_DESIGNS.some((d) => d === s.design)) look.design = s.design!;
    if (SIZES.some((d) => d === s.size)) look.size = s.size!;
    if (s.color && s.color in PICTURE_COLORS) look.color = s.color;
    if (PICTURE_FONTS.some((d) => d === s.font)) look.font = s.font!;
  } catch {
    /* nothing kept */
  }
  return look;
}

/** Makes a picture of a quote: what is seen is what is saved. Everything happens in the browser. */
export function PictureMaker({ q, labels: L, onClose }: { q: QuoteView; labels: QuoteLabels; onClose: () => void }) {
  const P = L.picture;
  const [look, setLook] = useState<PictureLook>(lastLook);
  const [busy, setBusy] = useState(false);
  const view = useRef<HTMLCanvasElement>(null);
  const run = useRef(0);

  const words = { text: q.text, author: q.author, source: q.source, note: q.sourceState === "unsure" ? L.unsure : null };
  useEffect(() => {
    const id = ++run.current;
    // Drawn aside, then shown: a slow font never leaves a half-made picture, and only the last choice lands.
    const c = document.createElement("canvas");
    void drawQuote(c, words, look).then(() => {
      const to = view.current;
      if (!to || id !== run.current) return;
      to.width = c.width;
      to.height = c.height;
      to.getContext("2d")?.drawImage(c, 0, 0);
      to.dataset.ready = "1";
    });
    try {
      localStorage.setItem(KEEP, JSON.stringify(look));
    } catch {
      /* private mode */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the quote does not change while this is open
  }, [look]);

  async function out(how: "save" | "share") {
    setBusy(true);
    try {
      const c = document.createElement("canvas");
      await drawQuote(c, words, look);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) return toast(P.failed);
      const name = `nirdeshona-quote-${q.id.slice(0, 8)}-${look.size}.png`;
      quoteSignal("picture", q);
      if (how === "share") {
        const file = new File([blob], name, { type: "image/png" });
        await navigator.share({ files: [file] }).catch(() => undefined);
      } else {
        downloadBlob(blob, name);
        toast(P.saved);
      }
    } finally {
      setBusy(false);
    }
  }
  const [canShare] = useState(() => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] }));
  const set = (p: Partial<PictureLook>) => setLook((l) => ({ ...l, ...p }));
  const chip = (on: boolean) => cn("inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition", on ? "border-transparent bg-primary text-primary-foreground" : "border-border hover:bg-foreground/[0.04]");
  const group = "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0";
  const head = "mb-2 text-xs font-semibold text-muted-foreground";

  return (
    <Overlay
      open
      onClose={onClose}
      side="full"
      z={95}
      title={P.title}
      closeLabel={L.close}
      className="md:w-[min(58rem,calc(100%-2rem))]"
      bodyClassName="flex flex-col gap-4 p-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:p-6"
      footer={
        <div className="flex gap-2">
          {canShare && (
            <button type="button" disabled={busy} onClick={() => void out("share")} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-border text-[15px] font-semibold transition hover:bg-foreground/[0.04] disabled:opacity-60">
              <Share2 className="size-5" /> {L.share}
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => void out("save")} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground transition disabled:opacity-60">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />} {P.save}
          </button>
        </div>
      }
    >
      {/* The preview stays in view while the choices scroll. */}
      <div className="sticky -top-4 z-10 -mx-4 flex h-[42dvh] shrink-0 items-center justify-center bg-muted p-4 md:static md:mx-0 md:h-auto md:min-h-0 md:rounded-2xl">
        <canvas ref={view} role="img" aria-label={`${q.text} — ${q.author}`} data-quote-picture className="max-h-full max-w-full rounded-lg object-contain md:max-h-[62dvh]" />
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <section>
          <h3 className={head}>{P.size}</h3>
          <div role="group" aria-label={P.size} className={group}>
            {SIZES.map((s) => (
              <button key={s} type="button" aria-pressed={look.size === s} onClick={() => set({ size: s })} className={cn(chip(look.size === s), "gap-2")}>
                <span aria-hidden className="block h-5 rounded-[3px] border-2 border-current" style={{ aspectRatio: `${PICTURE_SIZES[s][0]} / ${PICTURE_SIZES[s][1]}` }} /> {P.sizes[s]}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3 className={head}>{P.design}</h3>
          <div role="group" aria-label={P.design} className={group}>
            {PICTURE_DESIGNS.map((d) => (
              <button key={d} type="button" aria-pressed={look.design === d} onClick={() => set({ design: d })} className={chip(look.design === d)}>
                {P.designs[d]}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3 className={head}>{P.color}</h3>
          <div role="group" aria-label={P.color} className={cn(group, "py-1")}>
            {(Object.keys(PICTURE_COLORS) as PictureColor[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={look.color === k}
                aria-label={P.colors[k]}
                title={P.colors[k]}
                onClick={() => set({ color: k })}
                className={cn("grid size-11 shrink-0 place-items-center rounded-full border border-border ring-offset-2 ring-offset-card", look.color === k && "ring-2 ring-foreground")}
                style={{ background: PICTURE_COLORS[k].bg, color: PICTURE_COLORS[k].accent }}
              >
                {look.color === k ? <Check className="size-5" /> : <span aria-hidden className="size-3 rounded-full bg-current" />}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3 className={head}>{P.font}</h3>
          <div role="group" aria-label={P.font} className={group}>
            {PICTURE_FONTS.map((k) => (
              <button key={k} type="button" aria-pressed={look.font === k} onClick={() => set({ font: k })} className={chip(look.font === k)}>
                {P.fonts[k]}
              </button>
            ))}
          </div>
        </section>
        <p className="text-xs text-muted-foreground">{P.note}</p>
      </div>
    </Overlay>
  );
}
