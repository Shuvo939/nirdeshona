"use client";

import { useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Eraser, ExternalLink, FileDown, Images, Loader2, Undo2 } from "@/components/icons";
import { blank, makeFile, type FileType } from "@/lib/browser/photo-desk";
import { loadJsPdf } from "@/lib/browser/libs";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { PhotoText } from "@/lib/i18n/photo-studio";
import { clampSize, mmPx, PRESETS, presetOf } from "@/lib/tools/photo/presets";
import { layout, PAPERS } from "@/lib/tools/photo/print-sheet";
import type { Size } from "@/lib/tools/photo/view";
import { cn } from "@/lib/utils";

import { chip, field, fill, Slider, softBtn } from "../base/parts";
import type { Brush } from "./stage";
import type { Choice, Job } from "./state";

type Set = (to: Partial<Choice>, tag?: string) => void;
const num = (locale: Locale) => (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: 1 }).format(v);

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const LIMITS = [30, 50, 100, 200, 500];
/** The most a file may weigh: the usual limits, none, or a number of one's own. */
export function Limit({ value, onChange, T, locale, free = T.size.kbFree, title = T.size.kb }: { value: number | null; onChange: (v: number | null) => void; T: PhotoText; locale: Locale; free?: string; title?: string }) {
  const n = num(locale);
  return (
    <Group title={title}>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chip}>{free}</button>
        {LIMITS.map((v) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={chip}>{n(v)} KB</button>)}
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm lg:min-h-9">
          <input type="number" inputMode="numeric" min={3} max={20000} aria-label={T.size.kbOwn} placeholder="…" value={value ?? ""} onChange={(e) => onChange(e.target.value ? Math.min(20_000, Math.max(1, Math.round(+e.target.value))) : null)} className="w-14 bg-transparent text-base tabular-nums outline-none lg:text-sm" /> KB
        </label>
      </div>
    </Group>
  );
}
export function Kind({ value, onChange, title, extra }: { value: FileType | "same"; onChange: (v: FileType | "same") => void; title: string; extra?: string }) {
  return (
    <Group title={title}>
      <div className="flex flex-wrap gap-2">
        {extra && <button type="button" aria-pressed={value === "same"} onClick={() => onChange("same")} className={chip}>{extra}</button>}
        {(["jpg", "png", "webp"] as const).map((t) => <button key={t} type="button" aria-pressed={value === t} onClick={() => onChange(t)} className={cn(chip, "uppercase")}>{t === "webp" ? "WebP" : t}</button>)}
      </div>
    </Group>
  );
}

/** A number field that lets people type freely and counts only when it is a size. */
function Side({ label, value, unit, onChange }: { label: string; value: number; unit: "px" | "mm" | "inch"; onChange: (px: number) => void }) {
  const per = unit === "px" ? 1 : unit === "mm" ? 300 / 25.4 : 300;
  const shown = unit === "px" ? value : Math.round((value / per) * (unit === "mm" ? 10 : 100)) / (unit === "mm" ? 10 : 100);
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input
        type="number"
        inputMode="decimal"
        value={typed ?? shown}
        onChange={(e) => {
          setTyped(e.target.value);
          const px = Math.round(+e.target.value * per);
          if (px >= 16 && px <= 6000) onChange(px);
        }}
        onBlur={(e) => {
          if (typed !== null && e.target.value) onChange(clampSize(+e.target.value * per));
          setTyped(null);
        }}
        className={cn(field, "tabular-nums")}
      />
    </label>
  );
}

export function SizePanel({ job, c, locale, T, onPreset, onSize, onSet }: { job: Job; c: Choice; locale: Locale; T: PhotoText; onPreset: (key: string) => void; onSize: (frame: Size) => void; onSet: Set }) {
  const S = T.size;
  const n = num(locale);
  const [unit, setUnit] = useState<"px" | "mm" | "inch">("px");
  const list = PRESETS.filter((p) => (job === "signature" ? p.use === "sign" : p.use === "photo" && (job !== "passport" || p.mm)));
  const own = presetOf(c.preset);
  const day = (iso: string) => new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  const card = "flex min-h-14 flex-col items-start justify-center rounded-xl border border-border px-3 py-2 text-left transition hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";
  const names = S.presets as Record<string, string>;
  return (
    <div className="flex flex-col gap-5">
      <Group title={S.title}>
        <div className="grid grid-cols-2 gap-2">
          {job !== "passport" && (
            <button type="button" data-preset="keep" aria-pressed={c.preset === "keep"} onClick={() => onPreset("keep")} className={card}>
              <span className="text-sm font-semibold leading-snug">{S.keep}</span>
              <span className="text-xs leading-snug opacity-75">{S.keepText}</span>
            </button>
          )}
          {list.map((p) => (
            <button key={p.key} type="button" data-preset={p.key} aria-pressed={c.preset === p.key} onClick={() => onPreset(p.key)} className={card}>
              <span className="text-sm font-semibold leading-snug">{names[p.key]}</span>
              <span className="text-xs leading-snug tabular-nums opacity-75">{p.mm ? `${n(p.mm[0])}×${n(p.mm[1])} ${S.mm}` : `${n(p.w)}×${n(p.h)} px`}{p.maxKb && !p.mm ? ` · ≤${n(p.maxKb)} KB` : ""}</span>
            </button>
          ))}
          <button type="button" data-preset="custom" aria-pressed={c.preset === "custom"} onClick={() => onPreset("custom")} className={card}><span className="text-sm font-semibold">{S.custom}</span></button>
        </div>
        {own && (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {own.source ? <a href={own.source.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{fill(S.source, { name: own.source.name, on: day(own.source.on) })} <ExternalLink className="inline size-3" /></a> : S.usual}. {S.check}
          </p>
        )}
      </Group>
      {c.preset === "custom" && (
        <div className="flex items-end gap-2">
          <Side key={`w${unit}`} label={S.w} value={c.frame.w} unit={unit} onChange={(w) => onSize({ ...c.frame, w })} />
          <Side key={`h${unit}`} label={S.h} value={c.frame.h} unit={unit} onChange={(h) => onSize({ ...c.frame, h })} />
          <label className="flex w-24 flex-col gap-1 text-xs font-medium text-muted-foreground">
            {S.unit}
            <select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)} className={field}>
              {(["px", "mm", "inch"] as const).map((u) => <option key={u} value={u}>{S[u]}</option>)}
            </select>
          </label>
        </div>
      )}
      <div>
        <Limit value={c.maxKb} onChange={(maxKb) => onSet({ maxKb }, "kb")} T={T} locale={locale} />
        {c.preset === "keep" && c.maxKb !== null && <p className="mt-2 text-xs text-muted-foreground">{S.shrink}</p>}
      </div>
      {(c.preset === "keep" || c.preset === "custom") && <Kind title={S.type} value={c.bg === "none" && c.type === "jpg" ? "png" : c.type} onChange={(t) => onSet({ type: t as FileType, ...(t === "jpg" && c.bg === "none" ? { bg: "#ffffff" } : {}) })} />}
    </div>
  );
}

const COLOURS = [["white", "#ffffff"], ["sky", "#cfe5f7"], ["blue", "#2f6fd0"], ["grey", "#c9ccd1"], ["red", "#c62828"]] as const;

export function BackPanel({ c, cut, brush, setBrush, onRetry, onSet, locale, T }: { c: Choice; cut: "idle" | "work" | "ok" | "fail" | "nobody"; brush: Brush | null; setBrush: (b: Brush | null) => void; onRetry: () => void; onSet: Set; locale: Locale; T: PhotoText }) {
  const B = T.back;
  const own = c.bg.startsWith("#") && !COLOURS.some(([, v]) => v === c.bg);
  const swatch = "size-6 shrink-0 rounded-full border border-black/15";
  const pick = (bg: string) => {
    if (bg === "keep") setBrush(null);
    onSet({ bg }, bg.startsWith("#") ? "bg" : undefined);
  };
  return (
    <div className="flex flex-col gap-5">
      <Group title={B.title}>
        <div className="flex flex-wrap gap-2">
          <button type="button" data-bg="keep" aria-pressed={c.bg === "keep"} onClick={() => pick("keep")} className={chip}>{B.keep}</button>
          {COLOURS.map(([k, v]) => <button key={k} type="button" data-bg={k} aria-pressed={c.bg === v} onClick={() => pick(v)} className={chip}><span className={swatch} style={{ background: v }} /> {B[k]}</button>)}
          <button type="button" data-bg="none" aria-pressed={c.bg === "none"} onClick={() => pick("none")} className={chip}><span className={cn(swatch, "bg-[repeating-conic-gradient(#d4d4d8_0_25%,#fff_0_50%)] bg-[length:8px_8px]")} /> {B.none}</button>
          <label className={cn(chip, "cursor-pointer", own && "border-foreground ring-1 ring-foreground")}>
            <input type="color" value={own ? c.bg : "#e8d9c5"} onChange={(e) => pick(e.target.value)} className="size-6 cursor-pointer rounded-full border-0 bg-transparent p-0" /> {B.own}
          </label>
        </div>
        {c.bg === "none" && <p className="mt-2 text-xs text-muted-foreground">{B.noneText}</p>}
      </Group>
      {c.bg !== "keep" && (cut === "fail" || cut === "nobody") && (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-xl border border-danger/40 p-3 text-sm">
          <p>{cut === "fail" ? B.fail : B.nobody}</p>
          {cut === "fail" && <button type="button" onClick={onRetry} className={softBtn}>{B.again}</button>}
        </div>
      )}
      {c.bg !== "keep" && cut === "ok" && (
        <Group title={B.fix}>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!!brush && !brush.keep} onClick={() => setBrush({ keep: false, size: brush?.size ?? 0.06 })} className={chip}><Eraser className="size-4" /> {B.eraseBrush}</button>
            <button type="button" aria-pressed={!!brush?.keep} onClick={() => setBrush({ keep: true, size: brush?.size ?? 0.06 })} className={chip}><Undo2 className="size-4" /> {B.keepBrush}</button>
            {c.strokes.length > 0 && <button type="button" onClick={() => onSet({ strokes: [] })} className="min-h-11 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted lg:min-h-9">{B.clear}</button>}
          </div>
          {brush && <div className="mt-3"><Slider label={B.brush} value={Math.round(brush.size * 100)} rest={6} range={[1, 25]} shown={num(locale)(Math.round(brush.size * 100))} onChange={(v) => setBrush({ ...brush, size: v / 100 })} reset={T.light.reset} /></div>}
        </Group>
      )}
      {c.bg !== "keep" && <p className="text-xs leading-relaxed text-muted-foreground">{B.warn}</p>}
    </div>
  );
}

export function LightPanel({ c, tilt, onSet, onTilt, locale, T }: { c: Choice; tilt: boolean; onSet: Set; onTilt: (v: number) => void; locale: Locale; T: PhotoText }) {
  const L = T.light;
  const n = num(locale);
  const signed = (v: number) => (v > 0 ? `+${n(v)}` : n(v));
  return (
    <div className="flex flex-col gap-4">
      <Slider label={L.light} value={c.light} range={[-50, 50]} shown={signed(c.light)} onChange={(light) => onSet({ light }, "light")} reset={L.reset} />
      <Slider label={L.contrast} value={c.contrast} range={[-50, 50]} shown={signed(c.contrast)} onChange={(contrast) => onSet({ contrast }, "contrast")} reset={L.reset} />
      {tilt && <Slider label={L.tilt} value={c.view.tilt} range={[-20, 20]} step={0.5} shown={`${signed(c.view.tilt)}°`} onChange={onTilt} reset={L.reset} />}
      {tilt && <p className="text-xs leading-relaxed text-muted-foreground">{L.text}</p>}
    </div>
  );
}

export function InkPanel({ c, onSet, onInk, locale, T }: { c: Choice; onSet: Set; onInk: (to: Pick<Partial<Choice>, "ink" | "strength">, tag?: string) => void; locale: Locale; T: PhotoText }) {
  const I = T.ink;
  return (
    <div className="flex flex-col gap-5">
      <Group title={I.title}>
        <div className="flex flex-wrap gap-2">
          {(["black", "blue", "own"] as const).map((k) => <button key={k} type="button" aria-pressed={c.ink === k} onClick={() => onInk({ ink: k })} className={chip}>{I[k]}</button>)}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{I.rule}</p>
      </Group>
      <Slider label={I.strength} value={c.strength} rest={50} range={[0, 100]} shown={num(locale)(c.strength)} onChange={(strength) => onInk({ strength }, "strength")} reset={T.light.reset} />
      <Group title={I.back}>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={c.bg !== "none"} onClick={() => onSet({ bg: "#ffffff" })} className={chip}>{I.white}</button>
          <button type="button" aria-pressed={c.bg === "none"} onClick={() => onSet({ bg: "none" })} className={chip}>{I.clear}</button>
        </div>
      </Group>
    </div>
  );
}

/** Copies of the photo on one sheet, with thin lines for the scissors. */
export function SheetPanel({ mm, name, draw, off, locale, T }: { mm?: [number, number]; name: string; draw: (s: Size) => HTMLCanvasElement; off: boolean; locale: Locale; T: PhotoText }) {
  const S = T.sheet;
  const n = num(locale);
  const [paper, setPaper] = useState(PAPERS[1]);
  const [count, setCount] = useState<number>(Infinity);
  const [busy, setBusy] = useState(false);
  if (!mm) return <p className="text-sm leading-relaxed text-muted-foreground">{S.only}</p>;
  const l = layout(paper, mm, count);
  const counts = [4, 6, 8, 12].filter((x) => x < l.most);
  const make = async (kind: "pdf" | "jpg") => {
    setBusy(true);
    try {
      const size = { w: mmPx(mm[0]), h: mmPx(mm[1]) };
      const file = `${name}-${l.spots.length}x-${paper.key}`;
      if (kind === "pdf") {
        const one = await makeFile(draw, { w: size.w * 2, h: size.h * 2 }, { type: "jpg", dpi: 600 });
        const { jsPDF } = await loadJsPdf();
        const doc = new jsPDF({ unit: "mm", format: [l.w, l.h], orientation: l.wide ? "landscape" : "portrait" });
        const data = new Uint8Array(await one.blob.arrayBuffer());
        doc.setDrawColor(170).setLineWidth(0.1);
        for (const s of l.spots) {
          doc.addImage(data, "JPEG", s.x, s.y, mm[0], mm[1], "one");
          doc.rect(s.x, s.y, mm[0], mm[1]);
        }
        saveFile(doc.output("arraybuffer"), `${file}.pdf`, "application/pdf");
      } else {
        const px = { w: mmPx(l.w), h: mmPx(l.h) };
        const one = draw(size);
        const sheet = await makeFile(() => {
          const [c, g] = blank(px.w, px.h);
          g.fillStyle = "#fff";
          g.fillRect(0, 0, px.w, px.h);
          g.strokeStyle = "#aaa";
          for (const s of l.spots) {
            g.drawImage(one, mmPx(s.x), mmPx(s.y), size.w, size.h);
            g.strokeRect(mmPx(s.x) + 0.5, mmPx(s.y) + 0.5, size.w, size.h);
          }
          return c;
        }, px, { type: "jpg" });
        saveFile(sheet.blob, `${file}.jpg`, "image/jpeg");
      }
    } catch {
      toast(T.save.fail);
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-5">
      <Group title={S.title}>
        <div className="flex justify-center rounded-2xl bg-muted/60 p-4">
          <svg viewBox={`0 0 ${l.w} ${l.h}`} className="h-44 max-w-full bg-white shadow" role="img" aria-label={`${S[paper.key]}, ${n(l.spots.length)} ${S.copies}`} data-sheet={l.spots.length}>
            {l.spots.map((s, i) => (
              <g key={i} transform={`translate(${s.x} ${s.y})`}>
                <rect width={mm[0]} height={mm[1]} fill="#e4e4e7" stroke="#a1a1aa" strokeWidth="0.4" />
                <circle cx={mm[0] / 2} cy={mm[1] * 0.38} r={mm[0] * 0.2} fill="#a1a1aa" />
                <path d={`M${mm[0] * 0.12} ${mm[1]}c0-${mm[1] * 0.42} ${mm[0] * 0.76}-${mm[1] * 0.42} ${mm[0] * 0.76} 0z`} fill="#a1a1aa" />
              </g>
            ))}
          </svg>
        </div>
      </Group>
      <Group title={S.paper}>
        <div className="flex flex-wrap gap-2">{[PAPERS[1], PAPERS[0], PAPERS[2]].map((p) => <button key={p.key} type="button" aria-pressed={paper.key === p.key} onClick={() => setPaper(p)} className={chip}>{S[p.key]}</button>)}</div>
      </Group>
      <Group title={S.copies}>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={count >= l.most} onClick={() => setCount(Infinity)} className={chip}>{fill(S.most, { n: n(l.most) })}</button>
          {counts.map((x) => <button key={x} type="button" aria-pressed={count === x} onClick={() => setCount(x)} className={chip}>{n(x)}</button>)}
        </div>
      </Group>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={busy || off || !l.spots.length} onClick={() => void make("pdf")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-3 text-sm font-semibold text-background disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} {S.pdf}</button>
        <button type="button" disabled={busy || off || !l.spots.length} onClick={() => void make("jpg")} className={cn(softBtn, "px-2 lg:h-11")}><Images className="size-4" /> {S.jpg}</button>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{S.text}</p>
    </div>
  );
}
