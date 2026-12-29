"use client";

import { Download, ImageUp, RotateCcw, RotateCw, SlidersHorizontal, TriangleAlert } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { takeFiles } from "@/lib/browser/draft";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { bestQuality, clampSize, placement, PRESETS, type Fit } from "@/lib/tools/resize";
import { cn } from "@/lib/utils";

type Out = { url: string; bytes: number; fits: boolean; w: number; h: number };

const chip = "inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold transition";
const ADJ0 = { zoom: 1, x: 0, y: 0, bright: 100, contrast: 100, gray: false, bg: "#ffffff" };
const toBlob = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", q));

/** Resize and compress a photo or signature to an application form's exact size. Nothing is uploaded. */
export function PhotoResizer({ locale, t, start }: { locale: Locale; t: Dict["tools"]; /** The size it opens with. */ start?: string }) {
  const T = t.resizer;
  const first = PRESETS.find((p) => p.key === start) ?? PRESETS[0];
  const sign = first.key === "jobSign";
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [name, setName] = useState("photo");
  const [preset, setPreset] = useState<string>(first.key);
  const [w, setW] = useState(first.w);
  const [h, setH] = useState(first.h);
  const [maxKb, setMaxKb] = useState(first.maxKb);
  const [fit, setFit] = useState<Fit>(sign ? "fit" : "crop");
  const [turn, setTurn] = useState(0); // quarter turns
  const [out, setOut] = useState<Out | null>(null);
  const [adj, setAdj] = useState(sign ? { ...ADJ0, gray: true, contrast: 130 } : ADJ0);
  const [orig, setOrig] = useState<{ bytes: number; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const n = (v: number) => formatNumber(v, locale);

  const choose = (key: string) => {
    setPreset(key);
    const p = PRESETS.find((x) => x.key === key);
    if (p) {
      setW(p.w);
      setH(p.h);
      setMaxKb(p.maxKb);
      setFit(key === "jobSign" ? "fit" : "crop");
      setAdj((a) => ({ ...a, gray: key === "jobSign" ? true : a.gray, contrast: key === "jobSign" ? 130 : a.contrast }));
    }
  };

  // Redraw whenever the photo or a setting changes.
  useEffect(() => {
    if (!img) return;
    let cancelled = false;
    const run = async () => {
      setBusy(true);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = adj.bg; // forms expect a white (sometimes light blue) background
        ctx.fillRect(0, 0, w, h);
        const side = turn % 2 === 1;
        const sw = side ? img.height : img.width;
        const sh = side ? img.width : img.height;
        const base = placement(sw, sh, w, h, fit);
        // Zoom about the centre, then slide within the overflow so the frame stays covered.
        const pw = base.w * adj.zoom;
        const ph = base.h * adj.zoom;
        const p = { w: pw, h: ph, x: (w - pw) / 2 + (adj.x / 100) * Math.abs(pw - w) / 2, y: (h - ph) / 2 + (adj.y / 100) * Math.abs(ph - h) / 2 };
        ctx.imageSmoothingQuality = "high";
        ctx.filter = `brightness(${adj.bright}%) contrast(${adj.contrast}%)${adj.gray ? " grayscale(1)" : ""}`;
        ctx.save();
        ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
        ctx.rotate((turn * Math.PI) / 2);
        const dw = side ? p.h : p.w;
        const dh = side ? p.w : p.h;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        const r = await bestQuality(async (q) => (await toBlob(canvas, q)).size, maxKb * 1024);
        const final = await toBlob(canvas, r.quality);
        if (cancelled) return;
        setOut((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { url: URL.createObjectURL(final), bytes: final.size, fits: r.fits, w, h };
        });
      } catch {
        if (!cancelled) setError(T.failed);
      } finally {
        if (!cancelled) setBusy(false);
      }
    };
    const id = window.setTimeout(run, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [img, w, h, maxKb, fit, turn, adj, T.failed]);

  const load = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError(T.notImage);
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      setImg(bmp);
      setOrig({ bytes: file.size, w: bmp.width, h: bmp.height });
      setAdj((a) => ({ ...a, zoom: 1, x: 0, y: 0 }));
      setName(file.name.replace(/\.[^.]+$/, "") || "photo");
      setTurn(0);
    } catch {
      setError(T.notImage);
    }
  };

  // A photo chosen on the tools' home comes along.
  const loadRef = useRef(load);
  useEffect(() => {
    const [f] = takeFiles("image/");
    if (f) void loadRef.current(f);
  }, []);

  const field = "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-foreground/40";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <section
        className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-3xl bg-card p-5 shadow-soft"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void load(e.dataTransfer.files[0]);
        }}
      >
        {out && img ? (
          <>
            <div className="grid max-w-full place-items-center rounded-2xl bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local blob preview */}
              <img src={out.url} alt={T.preview} width={out.w} height={out.h} className="h-auto max-h-80 max-w-full object-contain shadow-soft" />
            </div>
            <p className={cn("flex items-center gap-1.5 text-sm font-semibold", out.fits ? "text-success" : "text-danger")}>
              {!out.fits && <TriangleAlert className="size-4" />}
              {n(out.w)} × {n(out.h)} px · {n(Math.ceil(out.bytes / 1024))} KB {out.fits ? `≤ ${n(maxKb)} KB ✓` : T.tooBig}
            </p>
            {orig && (
              <p className="-mt-2 text-xs text-muted-foreground">
                {T.original}: {n(orig.w)} × {n(orig.h)} px · {n(Math.ceil(orig.bytes / 1024))} KB
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <a
                href={out.url}
                download={`${name}-${out.w}x${out.h}.jpg`}
                aria-disabled={busy}
                className={cn("inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90", busy && "pointer-events-none opacity-60")}
              >
                <Download className="size-4" /> {T.download}
              </a>
              <button type="button" onClick={() => setTurn((v) => (v + 1) % 4)} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
                <RotateCw className="size-4" /> {T.rotate}
              </button>
              <button type="button" onClick={() => input.current?.click()} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-muted-foreground hover:bg-muted">
                <ImageUp className="size-4" /> {T.another}
              </button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="flex w-full flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border p-8 text-center hover:bg-muted/50">
            <ImageUp className="size-10 text-muted-foreground" />
            <span className="font-semibold">{T.pick}</span>
            <span className="text-sm text-muted-foreground">{T.pickHint}</span>
          </button>
        )}
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => void load(e.target.files?.[0])} />
      </section>

      <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{T.preset}</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.key} type="button" aria-pressed={preset === p.key} onClick={() => choose(p.key)} className={cn(chip, "h-auto min-h-9 flex-col items-start py-1.5 text-left", preset === p.key ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
                <span>{T.presets[p.key as keyof typeof T.presets]}</span>
                <span className="text-xs font-normal opacity-75">
                  {n(p.w)}×{n(p.h)} · ≤{n(p.maxKb)} KB
                </span>
              </button>
            ))}
            <button type="button" aria-pressed={preset === "custom"} onClick={() => setPreset("custom")} className={cn(chip, preset === "custom" ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {T.custom}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: T.width, v: w, set: setW },
            { label: T.height, v: h, set: setH },
            { label: T.maxKb, v: maxKb, set: setMaxKb },
          ].map((f) => (
            <label key={f.label} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              {f.label}
              <input
                type="number"
                inputMode="numeric"
                min={f.label === T.maxKb ? 5 : 16}
                value={f.v}
                onChange={(e) => {
                  setPreset("custom");
                  f.set(f.label === T.maxKb ? Math.max(5, Math.min(5000, Number(e.target.value) || 5)) : clampSize(Number(e.target.value)));
                }}
                className={field}
              />
            </label>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{T.shape}</p>
          <div className="flex gap-2">
            {(["crop", "fit"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={fit === f} onClick={() => setFit(f)} className={cn(chip, "h-auto min-h-9 flex-1 justify-center py-1.5 text-center leading-snug", fit === f ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
                {T[f]}
              </button>
            ))}
          </div>
        </div>
        <details className="rounded-2xl bg-muted/50 p-3" open={!!img}>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="size-4" /> {T.adjust}
          </summary>
          <div className="mt-3 grid gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="flex justify-between">
                {T.zoom} <span className="tabular-nums">{n(Math.round(adj.zoom * 100))}%</span>
              </span>
              <input type="range" min={1} max={3} step={0.05} value={adj.zoom} onChange={(e) => setAdj({ ...adj, zoom: Number(e.target.value) })} className="accent-foreground" />
            </label>
            {fit === "crop" && (
              <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="flex justify-between">
                {T.posX} <span className="tabular-nums">{n(adj.x)}</span>
              </span>
              <input type="range" min={-100} max={100} step={1} value={adj.x} onChange={(e) => setAdj({ ...adj, x: Number(e.target.value) })} className="accent-foreground" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="flex justify-between">
                {T.posY} <span className="tabular-nums">{n(adj.y)}</span>
              </span>
              <input type="range" min={-100} max={100} step={1} value={adj.y} onChange={(e) => setAdj({ ...adj, y: Number(e.target.value) })} className="accent-foreground" />
            </label>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="flex justify-between">
                {T.bright} <span className="tabular-nums">{n(adj.bright)}%</span>
              </span>
              <input type="range" min={50} max={150} step={1} value={adj.bright} onChange={(e) => setAdj({ ...adj, bright: Number(e.target.value) })} className="accent-foreground" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="flex justify-between">
                {T.contrast} <span className="tabular-nums">{n(adj.contrast)}%</span>
              </span>
              <input type="range" min={50} max={200} step={1} value={adj.contrast} onChange={(e) => setAdj({ ...adj, contrast: Number(e.target.value) })} className="accent-foreground" />
            </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={adj.gray} onClick={() => setAdj({ ...adj, gray: !adj.gray })} className={cn(chip, "h-8 px-3", adj.gray ? "bg-foreground text-background" : "bg-card")}>
                {T.gray}
              </button>
              <span className="ml-1 text-xs font-medium text-muted-foreground">{T.bg}:</span>
              {[
                { c: "#ffffff", l: T.white },
                { c: "#dbeafe", l: T.blue },
              ].map((b) => (
                <button key={b.c} type="button" aria-pressed={adj.bg === b.c} onClick={() => setAdj({ ...adj, bg: b.c })} className={cn(chip, "h-8 gap-1.5 px-3", adj.bg === b.c ? "bg-foreground text-background" : "bg-card")}>
                  <span className="size-3.5 rounded-full border border-border" style={{ background: b.c }} /> {b.l}
                </button>
              ))}
              <button type="button" onClick={() => setAdj(ADJ0)} className={cn(chip, "ml-auto h-8 gap-1 px-3 text-muted-foreground hover:bg-card")}>
                <RotateCcw className="size-3.5" /> {T.resetAdj}
              </button>
            </div>
            {preset === "jobSign" && <p className="text-xs text-muted-foreground">{T.signTip}</p>}
          </div>
        </details>
        <p className="rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">{T.note}</p>
      </section>
    </div>
  );
}
