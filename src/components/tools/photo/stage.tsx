"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

import type { PhotoText } from "@/lib/i18n/photo-studio";
import { drawView, type Levels, type Look } from "@/lib/browser/photo-desk";
import type { Head } from "@/lib/tools/photo/presets";
import { clampView, cropView, moveView, pointAt, type Size, type View } from "@/lib/tools/photo/view";
import { cn } from "@/lib/utils";

export type Stroke = { keep: boolean; /** Half its width, in pixels of the photo. */ r: number; at: [number, number][] };
export type Brush = { keep: boolean; /** Part of the frame's width. */ size: number };

const CHECKS = "bg-[repeating-conic-gradient(#d4d4d8_0_25%,#fff_0_50%)] bg-[length:18px_18px]";

/**
 * The frame, and the photo moving behind it. One finger or the mouse moves it, two fingers or the wheel make it
 * bigger; with the crop on its corners are pulled, with a brush it is drawn on.
 */
export function Stage({ levels, before, frame, view, look, head, crop, brush, split, loose, onView, onFrame, onStroke, box, T }: {
  levels: Levels;
  /** The photo as it came, for "before and after". */
  before: Levels;
  frame: Size;
  view: View;
  look: Look;
  head?: Head;
  crop: boolean;
  brush: Brush | null;
  split: number | null;
  /** The photo may leave the frame's edges bare. */
  loose: boolean;
  onView: (v: View, tag: string) => void;
  onFrame: (v: View, f: Size) => void;
  onStroke: (s: Stroke) => void;
  box?: RefObject<HTMLDivElement | null>;
  T: PhotoText;
}) {
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const old = useRef<HTMLCanvasElement>(null);
  const [room, setRoom] = useState<Size>({ w: 0, h: 0 });
  const [cut, setCut] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [line, setLine] = useState<[number, number][]>([]);
  const photo = { w: levels[0].width, h: levels[0].height };

  useLayoutEffect(() => {
    const el = area.current!;
    const see = () => setRoom({ w: el.clientWidth, h: el.clientHeight });
    see();
    const ro = new ResizeObserver(see);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const k = Math.min(room.w / frame.w, room.h / frame.h) || 0;
  const w = Math.max(1, Math.round(frame.w * k));
  const h = Math.max(1, Math.round(frame.h * k));

  useEffect(() => {
    if (w < 2 || !canvas.current) return;
    const id = requestAnimationFrame(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const size = { w: Math.round(w * dpr), h: Math.round(h * dpr) };
      if (canvas.current) drawView(levels, view, size, look, canvas.current);
      if (split !== null && old.current) drawView(before, view, size, { fill: "#fff", light: 0, contrast: 0 }, old.current);
    });
    return () => cancelAnimationFrame(id);
  }, [levels, before, view, look, w, h, split]);

  /* ---- fingers and mouse */
  const down = useRef(new Map<number, { x: number; y: number }>());
  const pull = useRef<{ corner: string; from: { x: number; y: number } } | null>(null);
  const live = useRef(view);
  useEffect(() => {
    live.current = view;
  }, [view]);
  const gesture = useRef(0);
  const go = (v: View) => {
    live.current = v;
    onView(v, `move${gesture.current}`);
  };
  const zoom = (by: number, X = w / 2, Y = h / 2) => {
    const v = live.current;
    const bigger = clampView({ ...v, span: v.span / by }, photo, frame, loose);
    // What is under the fingers stays under them.
    const [dx, dy] = [(X - w / 2) * (1 - v.span / bigger.span), (Y - h / 2) * (1 - v.span / bigger.span)];
    return moveView(bigger, dx, dy, w, photo, frame, loose);
  };
  const spot = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPhoto = (p: { x: number; y: number }): [number, number] => {
    const at = pointAt(live.current, photo, frame, (p.x / w) * frame.w, (p.y / h) * frame.h);
    return [at.x, at.y];
  };

  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!down.current.size) gesture.current++;
    down.current.set(e.pointerId, spot(e));
    if (brush && down.current.size === 1) setLine([onPhoto(spot(e))]);
  };
  const during = (e: PointerEvent<HTMLDivElement>) => {
    const was = down.current.get(e.pointerId);
    if (!was) return;
    const now = spot(e);
    const others = [...down.current.entries()].filter(([id]) => id !== e.pointerId);
    down.current.set(e.pointerId, now);
    if (others.length) {
      const o = others[0][1];
      setLine([]);
      const far = (p: { x: number; y: number }) => Math.max(20, Math.hypot(p.x - o.x, p.y - o.y));
      live.current = moveView(live.current, (now.x - was.x) / 2, (now.y - was.y) / 2, w, photo, frame, loose);
      go(zoom(far(now) / far(was), (now.x + o.x) / 2, (now.y + o.y) / 2));
    } else if (brush) setLine((l) => (l.length ? [...l, onPhoto(now)] : l));
    else go(moveView(live.current, now.x - was.x, now.y - was.y, w, photo, frame, loose));
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    down.current.delete(e.pointerId);
    if (brush && line.length && !down.current.size) onStroke({ keep: brush.keep, r: strokeR, at: line });
    setLine([]);
  };
  const strokeR = brush ? (brush.size * view.span * (view.turn % 2 ? photo.h : photo.w)) / 2 : 0;

  // React's own wheel listener may not stop the page from scrolling.
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheel.current = (e) => {
      e.preventDefault();
      const p = spot(e);
      go(zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 250), p.x, p.y));
    };
  });
  useEffect(() => {
    const el = canvas.current!.parentElement!;
    const on = (e: WheelEvent) => wheel.current(e);
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, []);

  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 24 : 6;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (e.key === "+" || e.key === "=") go(zoom(1.08));
    else if (e.key === "-") go(zoom(1 / 1.08));
    else if (by) go(moveView(live.current, by[0], by[1], w, photo, frame, loose));
    else return;
    e.preventDefault();
  };

  /* ---- the crop's corners and sides */
  const whole = { x: 0, y: 0, w, h };
  const now = cut ?? whole;
  const pulled = (corner: string, dx: number, dy: number) => {
    const least = 24;
    const o = { ...whole };
    if (corner.includes("w")) o.x = Math.min(w - least, Math.max(0, dx));
    if (corner.includes("n")) o.y = Math.min(h - least, Math.max(0, dy));
    o.w = (corner.includes("e") ? Math.min(w, Math.max(o.x + least, w + dx)) : w) - o.x;
    o.h = (corner.includes("s") ? Math.min(h, Math.max(o.y + least, h + dy)) : h) - o.y;
    return o;
  };
  const commit = (c: typeof whole) => {
    setCut(null);
    if (c.w > w - 2 && c.h > h - 2) return;
    const r = cropView(view, photo, frame, { x: c.x / k, y: c.y / k, w: c.w / k, h: c.h / k });
    onFrame(r.view, r.frame);
  };
  const handle = (corner: string) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      pull.current = { corner, from: { x: e.clientX, y: e.clientY } };
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (pull.current) setCut(pulled(corner, e.clientX - pull.current.from.x, e.clientY - pull.current.from.y));
    },
    onPointerUp: () => {
      if (pull.current && cut) commit(cut);
      pull.current = null;
    },
    onPointerCancel: () => {
      pull.current = null;
      setCut(null);
    },
    onKeyDown: (e: KeyboardEvent) => {
      const by = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (!by) return;
      e.preventDefault();
      e.stopPropagation();
      commit(pulled(corner, by[0], by[1]));
    },
  });

  const top = head ? head.top * 100 : 0;
  const tall = head ? head.size * 100 : 0;
  return (
    <div ref={area} className="relative grid size-full min-h-0 place-items-center">
      <div
        ref={box}
        role="application"
        tabIndex={0}
        aria-label={T.stage.label}
        data-stage={`${frame.w}x${frame.h}`}
        onPointerDown={start}
        onPointerMove={during}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={key}
        style={{ width: w, height: h }}
        className={cn("relative touch-none select-none overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_8px_30px_rgb(0_0_0/0.14)] outline-none focus-visible:ring-2 focus-visible:ring-foreground", CHECKS, brush ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing")}
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden />
        {split !== null && <canvas ref={old} className="absolute inset-0 size-full" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} aria-hidden />}
        {split !== null && <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)]" style={{ left: `${split}%` }} />}
        {head && !brush && split === null && (
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" data-guide>
            {[["rgb(0 0 0 / 0.45)", 3], ["white", 1.2]].map(([c, s]) => (
              <g key={c} fill="none" stroke={c as string} strokeWidth={s} strokeDasharray="5 4">
                <ellipse vectorEffect="non-scaling-stroke" cx="50" cy={top + tall / 2} rx={(tall * 0.38 * frame.h) / frame.w} ry={tall / 2} />
              </g>
            ))}
          </svg>
        )}
        {brush && line.length > 0 && (
          <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 size-full">
            <Trace line={line} view={view} photo={photo} frame={frame} k={k} width={brush.size * w} keep={brush.keep} />
          </svg>
        )}
        {crop && !brush && split === null && (
          <>
            <span aria-hidden className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.5),0_0_0_1px_rgb(0_0_0/0.5)]" style={{ left: now.x, top: now.y, width: now.w, height: now.h }} />
            {["nw", "n", "ne", "e", "se", "s", "sw", "w"].map((c) => {
              const x = c.includes("w") ? now.x : c.includes("e") ? now.x + now.w : now.x + now.w / 2;
              const y = c.includes("n") ? now.y : c.includes("s") ? now.y + now.h : now.y + now.h / 2;
              return (
                <button key={c} type="button" aria-label={`${T.stage.handle} ${c}`} data-handle={c} {...handle(c)} className="absolute grid size-11 touch-none place-items-center outline-none focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-foreground" style={{ left: Math.min(w - 44, Math.max(0, x - 22)), top: Math.min(h - 44, Math.max(0, y - 22)), cursor: `${c}-resize`, justifyItems: c.includes("w") ? "start" : c.includes("e") ? "end" : "center", alignItems: c.includes("n") ? "start" : c.includes("s") ? "end" : "center" }}>
                  <span className={cn("rounded-full border border-black/40 bg-white", c.length === 2 ? "size-4" : c === "n" || c === "s" ? "h-2 w-7" : "h-7 w-2")} />
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

/** The brush mark while it is being drawn. */
function Trace({ line, view, photo, frame, k, width, keep }: { line: [number, number][]; view: View; photo: Size; frame: Size; k: number; width: number; keep: boolean }) {
  // From the photo back to the frame: found by the point under the frame's corners, since the map is straight.
  const [o, x, y] = [pointAt(view, photo, frame, 0, 0), pointAt(view, photo, frame, frame.w, 0), pointAt(view, photo, frame, 0, frame.h)];
  const [ax, ay, bx, by] = [x.x - o.x, x.y - o.y, y.x - o.x, y.y - o.y];
  const det = ax * by - bx * ay;
  const pts = line.map(([px, py]) => {
    const [dx, dy] = [px - o.x, py - o.y];
    return `${(((dx * by - bx * dy) / det) * frame.w * k).toFixed(1)},${(((ax * dy - dx * ay) / det) * frame.h * k).toFixed(1)}`;
  });
  return <polyline points={[...pts, pts.at(-1)].join(" ")} fill="none" stroke={keep ? "rgb(34 197 94 / 0.5)" : "rgb(239 68 68 / 0.5)"} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}
