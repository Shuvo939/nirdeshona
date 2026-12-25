"use client";

import { Crop, FlipHorizontal2, Loader2, RotateCcw, RotateCw, SlidersHorizontal, Sparkles, Undo2, ZoomIn, ZoomOut } from "@/components/icons";
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

import { Overlay } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type ImageEditorLabels = {
  title: string;
  crop: string;
  adjust: string;
  filters: string;
  zoom: string;
  straighten: string;
  rotateLeft: string;
  rotateRight: string;
  flip: string;
  brightness: string;
  contrast: string;
  saturation: string;
  reset: string;
  cancel: string;
  save: string;
  hint: string;
  presets: Record<Preset, string>;
};

const PRESETS = {
  none: "",
  vivid: "saturate(1.35) contrast(1.08)",
  warm: "sepia(0.22) saturate(1.2) hue-rotate(-8deg)",
  cool: "saturate(1.05) hue-rotate(12deg) brightness(1.03)",
  mono: "grayscale(1) contrast(1.1)",
  fade: "contrast(0.88) brightness(1.08) saturate(0.8)",
  noir: "grayscale(1) contrast(1.45) brightness(0.92)",
} as const;
type Preset = keyof typeof PRESETS;

type State = { zoom: number; x: number; y: number; turn: number; angle: number; flip: boolean; bright: number; contrast: number; sat: number; preset: Preset };
const START: State = { zoom: 1, x: 0, y: 0, turn: 0, angle: 0, flip: false, bright: 100, contrast: 100, sat: 100, preset: "none" };

const filterOf = (s: State) => `brightness(${s.bright}%) contrast(${s.contrast}%) saturate(${s.sat}%) ${PRESETS[s.preset]}`.trim();

/**
 * Draws the image into a square of side S as the crop shows it. x / y are the offset of the
 * image centre in crop widths (so the same state renders at any size: the preview and the
 * 512 px output come out identical).
 */
function draw(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, s: State, S: number, H = S) {
  const quarter = s.turn % 2 !== 0;
  const w = quarter ? img.height : img.width;
  const h = quarter ? img.width : img.height;
  const rad = (s.angle * Math.PI) / 180;
  // Cover the crop, and grow enough that a straightened (tilted) image still covers it.
  const cover = Math.max(S / w, H / h) * (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)));
  ctx.save();
  ctx.clearRect(0, 0, S, H);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, S, H);
  ctx.filter = filterOf(s);
  ctx.translate(S / 2 + s.x * S, H / 2 + s.y * H);
  ctx.rotate(rad + (s.turn * Math.PI) / 2);
  const k = cover * s.zoom;
  ctx.scale(s.flip ? -k : k, k);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}

/** How far (in crop widths / heights) the image may move before an edge shows. `a` = width ÷ height of the crop. */
function limits(img: { width: number; height: number } | null, s: State, a = 1) {
  if (!img) return { x: 0, y: 0 };
  const quarter = s.turn % 2 !== 0;
  const w = quarter ? img.height : img.width;
  const h = quarter ? img.width : img.height;
  // Crop is 1 wide and 1/a tall.
  const base = Math.max(1 / w, 1 / a / h) * s.zoom;
  return { x: Math.max(0, (w * base - 1) / 2), y: Math.max(0, ((h * base) * a - 1) / 2) };
}

function clampState(img: { width: number; height: number } | null, s: State, a = 1): State {
  const l = limits(img, s, a);
  return { ...s, x: Math.max(-l.x, Math.min(l.x, s.x)), y: Math.max(-l.y, Math.min(l.y, s.y)) };
}

/**
 * Photo editor for a picked image: crop (round or square), drag, pinch / wheel / slider zoom,
 * 90° turns, straighten, mirror, brightness / contrast / saturation and filter presets.
 * Returns a square WebP (or PNG where WebP can't be encoded) of `size` px.
 */
export function ImageEditor({
  file,
  onCancel,
  onSave,
  labels: L,
  round = true,
  size = 512,
  aspect = 1,
}: {
  /** Crop width ÷ height (a cover is 3). `size` is then the width. */
  aspect?: number;
  file: File | null;
  onCancel: () => void;
  onSave: (out: File) => Promise<void> | void;
  labels: ImageEditorLabels;
  round?: boolean;
  size?: number;
}) {
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [s, setS] = useState<State>(START);
  const [tab, setTab] = useState<"crop" | "adjust" | "filters">("crop");
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const thumbs = useRef<Record<string, HTMLCanvasElement | null>>({});
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    if (!file) return;
    let live = true;
    createImageBitmap(file)
      .then((b) => {
        if (!live) return b.close();
        setImg(b);
        setS(START);
        setTab("crop");
      })
      .catch(() => onCancel());
    return () => {
      live = false;
    };
  }, [file, onCancel]);
  useEffect(() => () => img?.close(), [img]);

  const set = useCallback((patch: Partial<State>) => setS((v) => clampState(img, { ...v, ...patch }, aspect)), [img, aspect]);

  // Preview: redraw on every change, at device pixel ratio for a sharp image.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const css = c.clientWidth;
    const px = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
    const ph = Math.round(px / aspect);
    if (c.width !== px || c.height !== ph) {
      c.width = px;
      c.height = ph;
    }
    const id = requestAnimationFrame(() => draw(c.getContext("2d")!, img, s, px, ph));
    return () => cancelAnimationFrame(id);
  }, [img, s, aspect]);

  // Filter thumbnails (only while that tab is open).
  useEffect(() => {
    if (tab !== "filters" || !img) return;
    for (const p of Object.keys(PRESETS) as Preset[]) {
      const c = thumbs.current[p];
      if (!c) continue;
      c.width = c.height = 128;
      draw(c.getContext("2d")!, img, { ...s, preset: p }, 128);
    }
  }, [tab, img, s]);

  function down(e: RPointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: s.zoom };
    }
  }
  function move(e: RPointerEvent<HTMLCanvasElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    if (pointers.current.size >= 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      set({ zoom: Math.max(1, Math.min(5, (gesture.current.zoom * d) / gesture.current.dist)) });
      return;
    }
    const w = e.currentTarget.clientWidth;
    const hh = e.currentTarget.clientHeight || w;
    setS((v) => clampState(img, { ...v, x: v.x + (now.x - prev.x) / w, y: v.y + (now.y - prev.y) / hh }, aspect));
  }
  function up(e: RPointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
  }

  async function save() {
    if (!img) return;
    setBusy(true);
    try {
      const out = document.createElement("canvas");
      out.width = size;
      out.height = Math.round(size / aspect);
      draw(out.getContext("2d")!, img, s, out.width, out.height);
      const blob =
        (await new Promise<Blob | null>((r) => out.toBlob(r, "image/webp", 0.9))) ?? (await new Promise<Blob | null>((r) => out.toBlob(r, "image/png")));
      if (!blob) throw new Error("encode");
      const ext = blob.type === "image/webp" ? "webp" : "png";
      await onSave(new File([blob], `photo.${ext}`, { type: blob.type }));
    } finally {
      setBusy(false);
    }
  }

  const slider = (label: string, value: number, min: number, max: number, onChange: (v: number) => void, fmt = (v: number) => String(v)) => (
    <label className="flex flex-col gap-1.5">
      <span className="flex justify-between text-xs font-semibold text-muted-foreground">
        <span>{label}</span>
        <span className="tabular-nums text-foreground">{fmt(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="nd-range w-full" />
    </label>
  );
  const tool = "grid size-10 place-items-center rounded-full bg-muted text-foreground transition hover:bg-border disabled:opacity-40";
  const tabs = [
    ["crop", L.crop, <Crop key="c" className="size-4" />],
    ["adjust", L.adjust, <SlidersHorizontal key="a" className="size-4" />],
    ["filters", L.filters, <Sparkles key="f" className="size-4" />],
  ] as const;

  return (
    <Overlay
      open={!!file}
      onClose={() => !busy && onCancel()}
      side="full"
      title={L.title}
      closeLabel={L.cancel}
      z={95}
      footer={
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setS(START)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted">
            <Undo2 className="size-4" /> {L.reset}
          </button>
          <span className="flex-1" />
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
            {L.cancel}
          </button>
          <button type="button" onClick={save} disabled={busy || !img} className="inline-flex min-w-24 items-center justify-center gap-1.5 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : L.save}
          </button>
        </div>
      }
    >
      {/* Full screen: the crop keeps the real shape — a circle for the photo, the wide 3:1 for a cover. */}
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3.5 p-4">
        <div style={{ aspectRatio: String(aspect) }} className={cn("relative mx-auto w-full touch-none", aspect > 1 ? "" : "max-w-[min(440px,52svh)]", "select-none overflow-hidden rounded-2xl bg-[repeating-conic-gradient(var(--muted)_0_25%,var(--card)_0_50%)] bg-[length:20px_20px]")}>
          <canvas
            ref={canvas}
            className="size-full cursor-grab active:cursor-grabbing"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onWheel={(e) => set({ zoom: Math.max(1, Math.min(5, s.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))) })}
            aria-label={L.hint}
          />
          {/* Crop mask and rule-of-thirds grid */}
          <div className={cn("pointer-events-none absolute inset-0", round ? "rounded-full" : "rounded-none")} style={{ boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }} />
          <div className={cn("pointer-events-none absolute inset-0 overflow-hidden ring-2 ring-white/90", round ? "rounded-full" : "")}>
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
          </div>
          {!img && (
            <div className="absolute inset-0 grid place-items-center">
              <Loader2 className="size-6 animate-spin text-white" />
            </div>
          )}
        </div>
        <p className="-mt-1 hidden text-center text-xs text-muted-foreground sm:block">{L.hint}</p>

        <div role="tablist" className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
          {tabs.map(([k, label, icon]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold transition", tab === k ? "bg-card shadow-soft" : "text-muted-foreground")}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {tab === "crop" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <button type="button" className={tool} onClick={() => set({ zoom: Math.max(1, s.zoom / 1.2) })} aria-label={L.zoom} disabled={s.zoom <= 1}>
                <ZoomOut className="size-4" />
              </button>
              <input type="range" min={100} max={500} value={Math.round(s.zoom * 100)} onChange={(e) => set({ zoom: Number(e.target.value) / 100 })} className="nd-range flex-1" aria-label={L.zoom} />
              <button type="button" className={tool} onClick={() => set({ zoom: Math.min(5, s.zoom * 1.2) })} aria-label={L.zoom} disabled={s.zoom >= 5}>
                <ZoomIn className="size-4" />
              </button>
            </div>
            {slider(L.straighten, s.angle, -45, 45, (v) => set({ angle: v }), (v) => `${v > 0 ? "+" : ""}${v}°`)}
            <div className="flex justify-center gap-3">
              <button type="button" className={tool} onClick={() => set({ turn: (s.turn + 3) % 4, x: 0, y: 0 })} aria-label={L.rotateLeft} title={L.rotateLeft}>
                <RotateCcw className="size-4" />
              </button>
              <button type="button" className={tool} onClick={() => set({ turn: (s.turn + 1) % 4, x: 0, y: 0 })} aria-label={L.rotateRight} title={L.rotateRight}>
                <RotateCw className="size-4" />
              </button>
              <button type="button" className={cn(tool, s.flip && "bg-foreground text-background hover:bg-foreground")} onClick={() => set({ flip: !s.flip })} aria-pressed={s.flip} aria-label={L.flip} title={L.flip}>
                <FlipHorizontal2 className="size-4" />
              </button>
            </div>
          </div>
        )}

        {tab === "adjust" && (
          <div className="flex flex-col gap-4">
            {slider(L.brightness, s.bright, 50, 150, (v) => set({ bright: v }), (v) => `${v - 100 > 0 ? "+" : ""}${v - 100}`)}
            {slider(L.contrast, s.contrast, 50, 150, (v) => set({ contrast: v }), (v) => `${v - 100 > 0 ? "+" : ""}${v - 100}`)}
            {slider(L.saturation, s.sat, 0, 200, (v) => set({ sat: v }), (v) => `${v - 100 > 0 ? "+" : ""}${v - 100}`)}
          </div>
        )}

        {tab === "filters" && (
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {(Object.keys(PRESETS) as Preset[]).map((p) => (
              <button key={p} type="button" onClick={() => set({ preset: p })} aria-pressed={s.preset === p} className="flex shrink-0 flex-col items-center gap-1.5">
                <canvas
                  ref={(el) => {
                    thumbs.current[p] = el;
                  }}
                  className={cn("size-16 rounded-full ring-2 ring-offset-2 ring-offset-card transition", s.preset === p ? "ring-foreground" : "ring-transparent")}
                />
                <span className={cn("text-xs", s.preset === p ? "font-semibold" : "text-muted-foreground")}>{L.presets[p]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Overlay>
  );
}
