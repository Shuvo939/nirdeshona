"use client";

import { useEffect, useRef, useState } from "react";

import { Loader2 } from "@/components/icons";
import { SIZES, type Design } from "@/lib/quotes/studio/catalog";
import { snap } from "@/lib/quotes/studio/rules";
import { cn } from "@/lib/utils";

import { drawDesign, type DrawOptions, type PictureQuote } from "./draw";

type Point = { x: number; y: number };

/** The big picture. What is seen is what is saved; the words follow the finger. */
export function Preview({ q, d, own, label, onMove }: { q: PictureQuote; d: Design; own: DrawOptions["own"]; label: string; /** `end`: the finger is up, one step for "undo". */ onMove: (to: Partial<Design>, end: boolean) => void }) {
  const view = useRef<HTMLCanvasElement>(null);
  const [W, H] = SIZES[d.size];
  const [guides, setGuides] = useState({ x: false, y: false });
  const [ready, setReady] = useState(false);

  // The newest wish is drawn as soon as the last one is done: no waiting line builds up on a slow phone.
  const want = useRef<(() => Promise<void>) | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    want.current = async () => {
      const c = document.createElement("canvas");
      await drawDesign(c, q, d, { k: Math.min(1, (Math.max(320, view.current?.clientWidth ?? 360) * Math.min(3, devicePixelRatio || 1)) / W), own });
      const to = view.current;
      if (!to) return;
      to.width = c.width;
      to.height = c.height;
      to.getContext("2d")?.drawImage(c, 0, 0);
      to.dataset.ready = d.size;
      setReady(true);
    };
    if (busy.current) return;
    busy.current = true;
    void (async () => {
      while (want.current) {
        const job = want.current;
        want.current = null;
        await job().catch(() => undefined);
      }
      busy.current = false;
    })();
  }, [q, d, own, W]);

  const fingers = useRef(new Map<number, Point>());
  const from = useRef<{ mid: Point; gap: number; x: number; y: number; scale: number } | null>(null);
  const mark = () => {
    const p = [...fingers.current.values()];
    const mid = { x: p.reduce((s, a) => s + a.x, 0) / p.length, y: p.reduce((s, a) => s + a.y, 0) / p.length };
    return { mid, gap: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const start = () => (from.current = fingers.current.size ? { ...mark(), x: d.x, y: d.y, scale: d.scale } : null);
  const to = (end: boolean) => {
    const f = from.current;
    const box = view.current?.getBoundingClientRect();
    if (!f || !box || !fingers.current.size) return;
    const now = mark();
    const x = snap(f.x + ((now.mid.x - f.mid.x) / box.width) * 1000);
    const y = snap(f.y + ((now.mid.y - f.mid.y) / box.height) * 1000);
    const scale = f.gap && now.gap ? Math.max(50, Math.min(160, Math.round((f.scale * now.gap) / f.gap))) : f.scale;
    setGuides({ x: !end && x === 0, y: !end && y === 0 });
    onMove({ x, y, scale }, end);
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    if (fingers.current.size === 1) to(true);
    fingers.current.delete(e.pointerId);
    start();
    if (!fingers.current.size) setGuides({ x: false, y: false });
  };

  return (
    <div className="grid size-full place-items-center [container-type:size]">
    <div
      role="img"
      aria-label={`${label} ${q.text}${q.author ? ` — ${q.author}` : ""}`}
      tabIndex={0}
      data-studio-preview
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        start();
      }}
      onPointerMove={(e) => {
        if (!fingers.current.has(e.pointerId)) return;
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        to(false);
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={(e) => {
        const s = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
        if (!s) return;
        e.preventDefault();
        onMove({ x: snap(d.x + s[0]), y: snap(d.y + s[1]) }, true);
      }}
      className="relative cursor-move touch-none select-none overflow-hidden rounded-lg shadow-float outline-offset-4"
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100cqw, ${(W / H) * 100}cqh)` }}
    >
      <canvas ref={view} data-quote-picture width={W / 4} height={H / 4} className={cn("block size-full transition-opacity", !ready && "opacity-0")} />
      {!ready && <Loader2 className="absolute inset-0 m-auto size-7 animate-spin text-muted-foreground" />}
      {guides.x && <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-[#ff3b7f]" />}
      {guides.y && <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-[#ff3b7f]" />}
    </div>
    </div>
  );
}
