"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";

/** The part of the page to read, each side from 0 to 1. */
export type Box = { l: number; t: number; r: number; b: number };
export const WHOLE: Box = { l: 0, t: 0, r: 1, b: 1 };
const MIN = 0.08;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const CORNERS = [
  { x: "l", y: "t", at: "-left-5 -top-5 cursor-nwse-resize", mark: "left-4 top-4 border-l-4 border-t-4 rounded-tl-md" },
  { x: "r", y: "t", at: "-right-5 -top-5 cursor-nesw-resize", mark: "right-4 top-4 border-r-4 border-t-4 rounded-tr-md" },
  { x: "l", y: "b", at: "-bottom-5 -left-5 cursor-nesw-resize", mark: "bottom-4 left-4 border-b-4 border-l-4 rounded-bl-md" },
  { x: "r", y: "b", at: "-bottom-5 -right-5 cursor-nwse-resize", mark: "bottom-4 right-4 border-b-4 border-r-4 rounded-br-md" },
] as const;

/** A page with a frame of any shape over it: drag a corner, move the frame, or use the arrow keys. */
export function CropBox({ url, ratio, box, onChange, label, n }: { url: string; ratio: number; box: Box; onChange: (b: Box) => void; label: string; n: (v: number) => string }) {
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ kind: "move" | number; x: number; y: number; box: Box } | null>(null);

  const moved = (from: Box, kind: "move" | number, dx: number, dy: number): Box => {
    if (kind === "move") {
      const x = clamp(dx, -from.l, 1 - from.r);
      const y = clamp(dy, -from.t, 1 - from.b);
      return { l: from.l + x, r: from.r + x, t: from.t + y, b: from.b + y };
    }
    const c = CORNERS[kind];
    const next = { ...from };
    if (c.x === "l") next.l = clamp(from.l + dx, 0, from.r - MIN);
    else next.r = clamp(from.r + dx, from.l + MIN, 1);
    if (c.y === "t") next.t = clamp(from.t + dy, 0, from.b - MIN);
    else next.b = clamp(from.b + dy, from.t + MIN, 1);
    return next;
  };
  const down = (kind: "move" | number, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { kind, x: e.clientX, y: e.clientY, box };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    const r = area.current?.getBoundingClientRect();
    if (!d || !r) return;
    onChange(moved(d.box, d.kind, (e.clientX - d.x) / r.width, (e.clientY - d.y) / r.height));
  };
  const up = () => (drag.current = null);

  return (
    <div className="flex justify-center px-3 py-3">
      <div ref={area} className="relative max-w-full touch-none select-none" style={{ aspectRatio: ratio, width: `min(100%, calc(48dvh * ${ratio}))` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo in the browser's memory */}
        <img src={url} alt="" draggable={false} className="size-full rounded-md object-fill" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-md">
          <div className="absolute" style={{ left: `${box.l * 100}%`, top: `${box.t * 100}%`, right: `${(1 - box.r) * 100}%`, bottom: `${(1 - box.b) * 100}%`, boxShadow: "0 0 0 9999px rgb(0 0 0 / .5)" }} />
        </div>
        <div
          onPointerDown={(e) => down("move", e)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={cn("absolute cursor-move outline outline-2 outline-white/90")}
          style={{ left: `${box.l * 100}%`, top: `${box.t * 100}%`, right: `${(1 - box.r) * 100}%`, bottom: `${(1 - box.b) * 100}%` }}
        >
          {CORNERS.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-label={label.replace("{n}", n(i + 1))}
              onPointerDown={(e) => down(i, e)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={(e) => {
                const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
                if (!d) return;
                e.preventDefault();
                onChange(moved(box, i, d[0], d[1]));
              }}
              className={cn("absolute size-11 touch-none", c.at)}
            >
              <span className={cn("absolute size-5 border-white drop-shadow-[0_0_2px_rgb(0_0_0/.8)]", c.mark)} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
