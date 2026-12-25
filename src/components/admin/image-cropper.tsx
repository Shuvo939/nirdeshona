"use client";

import { Crop, Loader2, X } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { clampCrop, initialCrop, type CropBox } from "@/lib/admin/media-core";
import { cn } from "@/lib/utils";

import { btnGhost, btnPrimary } from "./ui";

const RATIOS: { label: string; value: number | null }[] = [
  { label: "Free", value: null },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];

type Drag = { mode: "move" | "nw" | "ne" | "sw" | "se"; startX: number; startY: number; box: CropBox };

/**
 * Crop an image in the browser. `src` must be same-origin (/api/media/<key>) so the canvas can be read.
 * Calls `onCrop` with a WebP of the chosen area; the caller uploads it and swaps the file.
 */
export function ImageCropper({ src, name, onCrop, onClose }: { src: string; name: string; onCrop: (file: File) => Promise<void>; onClose: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [ratio, setRatio] = useState<number | null>(null);
  const [box, setBox] = useState<CropBox>({ x: 0, y: 0, w: 0, h: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const el = img.current;
    if (!el || !size) return;
    const measure = () => setScale(el.clientWidth / size.w || 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const pickRatio = (r: number | null) => {
    setRatio(r);
    if (size) setBox(initialCrop(size.w, size.h, r));
  };

  const onDown = (mode: Drag["mode"]) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ mode, startX: e.clientX, startY: e.clientY, box });
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag || !size) return;
    const dx = (e.clientX - drag.startX) / scale;
    const dy = (e.clientY - drag.startY) / scale;
    const b = drag.box;
    if (drag.mode === "move") return setBox(clampCrop({ ...b, x: b.x + dx, y: b.y + dy }, size.w, size.h, null));
    // Resize: the opposite corner stays where it was.
    const ax = drag.mode.includes("w") ? b.x + b.w : b.x;
    const ay = drag.mode.includes("n") ? b.y + b.h : b.y;
    const px = Math.min(Math.max(0, (drag.mode.includes("w") ? b.x : b.x + b.w) + dx), size.w);
    const py = Math.min(Math.max(0, (drag.mode.includes("n") ? b.y : b.y + b.h) + dy), size.h);
    let w = Math.abs(px - ax);
    let h = ratio ? w / ratio : Math.abs(py - ay);
    if (ratio) {
      const room = drag.mode.includes("n") ? ay : size.h - ay;
      if (h > room) {
        h = room;
        w = h * ratio;
      }
    }
    const x = drag.mode.includes("w") ? ax - w : ax;
    const y = drag.mode.includes("n") ? ay - h : ay;
    setBox(clampCrop({ x, y, w, h }, size.w, size.h, ratio));
  };

  const nudge = (e: React.KeyboardEvent) => {
    if (!size) return;
    const step = e.shiftKey ? 20 : 4;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    setBox((b) => clampCrop({ ...b, x: b.x + d[0], y: b.y + d[1] }, size.w, size.h, null));
  };

  const apply = async () => {
    if (!img.current || !size) return;
    setBusy(true);
    setErr(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = box.w;
      canvas.height = box.h;
      canvas.getContext("2d")!.drawImage(img.current, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.9));
      if (!blob) throw new Error("This browser could not encode the image");
      const type = blob.type || "image/webp";
      await onCrop(new File([blob], name.replace(/\.[^.]+$/, "") + (type === "image/webp" ? ".webp" : ".png"), { type }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Crop failed");
      setBusy(false);
    }
  };

  const s = (n: number) => `${n * scale}px`;
  const handle = "absolute size-4 rounded-full border-2 border-white bg-foreground shadow touch-none";

  return (
    <div className="fixed inset-0 z-[210] flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={(e) => e.stopPropagation()}>
      <div role="dialog" aria-modal aria-label="Crop image" className="flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-card shadow-float sm:rounded-3xl">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <p className="flex items-center gap-2 font-semibold">
            <Crop className="size-4" /> Crop image
          </p>
          <button type="button" aria-label="Close" disabled={busy} onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-muted">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-muted/60 p-3">
          <div className="relative inline-block select-none" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={img}
              src={src}
              alt=""
              draggable={false}
              className="block max-h-[60dvh] max-w-full"
              onLoad={(e) => {
                const el = e.currentTarget;
                setSize({ w: el.naturalWidth, h: el.naturalHeight });
                setBox(initialCrop(el.naturalWidth, el.naturalHeight, ratio));
              }}
              onError={() => setErr("The image could not be loaded")}
            />
            {size && (
              <>
                {/* Dimmed outside: one huge shadow around the box. */}
                <div
                  role="group"
                  aria-roledescription="crop area"
                  tabIndex={0}
                  aria-label="Crop area — drag or use the arrow keys to move"
                  title={`${box.w}×${box.h} at ${box.x}, ${box.y}`}
                  onKeyDown={nudge}
                  onPointerDown={onDown("move")}
                  className="absolute cursor-move touch-none outline-none ring-2 ring-white focus-visible:ring-4"
                  style={{ left: s(box.x), top: s(box.y), width: s(box.w), height: s(box.h), boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }}
                >
                  <span className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }, (_, i) => (
                      <span key={i} className="border border-white/30" />
                    ))}
                  </span>
                  <span onPointerDown={onDown("nw")} className={cn(handle, "-left-2 -top-2 cursor-nwse-resize")} />
                  <span onPointerDown={onDown("ne")} className={cn(handle, "-right-2 -top-2 cursor-nesw-resize")} />
                  <span onPointerDown={onDown("sw")} className={cn(handle, "-bottom-2 -left-2 cursor-nesw-resize")} />
                  <span onPointerDown={onDown("se")} className={cn(handle, "-bottom-2 -right-2 cursor-nwse-resize")} />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border p-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Aspect ratio">
            {RATIOS.map((r) => (
              <button
                key={r.label}
                type="button"
                aria-pressed={ratio === r.value}
                onClick={() => pickRatio(r.value)}
                className={cn("h-8 rounded-full border px-3 text-sm font-medium", ratio === r.value ? "border-foreground bg-foreground text-background" : "border-border")}
              >
                {r.label}
              </button>
            ))}
            {size && <span className="ml-auto text-xs tabular-nums text-muted-foreground">{box.w}×{box.h}px</span>}
          </div>
          {err && <p className="text-sm text-danger">{err}</p>}
          <p className="text-xs text-muted-foreground">The cropped copy replaces this file everywhere it is used. The original is deleted.</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={btnPrimary} disabled={busy || !size} onClick={apply}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Crop className="size-4" />} Crop &amp; replace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
