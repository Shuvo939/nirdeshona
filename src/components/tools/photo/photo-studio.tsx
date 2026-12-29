"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Camera, Check, CircleAlert, Crop, Download, FileText, IdCard, ImageDown, ImageUp, Images, Loader2, Maximize, Palette, PenLine, Printer, Redo2, RotateCw, ScanFace, SplitSquareHorizontal, Sun, Undo2, ZoomIn, ZoomOut } from "@/components/icons";
import { handFiles, takeFiles } from "@/lib/browser/draft";
import { useHistory } from "@/lib/browser/history";
import { blank, cutPerson, drawView, findFace, forgetPhoto, isPhoto, keepPhoto, keptPhoto, levelsOf, makeFile, openPhoto, PHOTO_TYPES, type Kept, type Look, type Made, type Photo } from "@/lib/browser/photo-desk";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { PhotoText } from "@/lib/i18n/photo-studio";
import type { Box } from "@/lib/tools/photo/face";
import { inkBox, inkOnly } from "@/lib/tools/photo/ink";
import { KB } from "@/lib/tools/photo/kb";
import { presetOf } from "@/lib/tools/photo/presets";
import { clampView, coverView, headNow, wholeView } from "@/lib/tools/photo/view";
import { taskPath, type TaskId } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

import { fill, iconBtn, softBtn } from "../base/parts";
import { BackPanel, InkPanel, LightPanel, SheetPanel, SizePanel } from "./panels";
import { Stage, type Brush } from "./stage";
import { firstChoice, placed, toPreset, type Choice, type Job } from "./state";

type Tab = "size" | "back" | "light" | "ink" | "sheet";
const TABS: Record<Job, Tab[]> = { resize: ["size", "back", "light"], passport: ["size", "back", "light", "sheet"], signature: ["ink", "size", "light"], background: ["back", "light", "size"] };
const TAB_ICON = { size: Crop, back: Palette, light: Sun, ink: PenLine, sheet: Printer };
const NEXT: Record<Job, TaskId[]> = {
  resize: ["photo/background", "photo/passport", "cv/make", "pdf/images-to-pdf"],
  passport: ["cv/make", "photo/resize", "pdf/images-to-pdf"],
  signature: ["pdf/images-to-pdf"],
  background: ["photo/passport", "photo/resize", "cv/make"],
};
type Cut = { state: "idle" | "work" | "ok" | "fail" | "nobody"; canvas: HTMLCanvasElement | null };
type Saved = { job: Job; choice: Choice };
/** The photo goes along when another photo tool is opened. */
let atHand: Photo | null = null;
const LAST = "photo";

/** A phone photo of a signature is plenty at this size. */
const INK_SIDE = 1800;
function inkCanvas(src: HTMLCanvasElement, ink: Choice["ink"], strength: number): HTMLCanvasElement | null {
  const k = Math.min(1, INK_SIDE / Math.max(src.width, src.height));
  const [c, g] = blank(src.width * k, src.height * k);
  g.drawImage(src, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height);
  inkOnly(img.data, c.width, c.height, ink, strength);
  const b = inkBox(img.data, c.width, c.height);
  if (!b) return null;
  g.putImageData(img, 0, 0);
  const [out, o] = blank(b.w, b.h);
  o.drawImage(c, -b.x, -b.y);
  return out;
}

/** The brush on top of the cut: rubbed out, or brought back from the photo itself. */
function mend(cut: HTMLCanvasElement, photo: HTMLCanvasElement, strokes: Choice["strokes"]): HTMLCanvasElement {
  if (!strokes.length) return cut;
  const [c, g] = blank(cut.width, cut.height);
  g.drawImage(cut, 0, 0);
  g.lineCap = g.lineJoin = "round";
  const own = g.createPattern(photo, "no-repeat")!;
  for (const s of strokes) {
    g.globalCompositeOperation = s.keep ? "source-over" : "destination-out";
    g.strokeStyle = s.keep ? own : "#000";
    g.lineWidth = s.r * 2;
    g.beginPath();
    g.moveTo(...s.at[0]);
    for (const p of s.at.slice(1)) g.lineTo(...p);
    if (s.at.length === 1) g.lineTo(s.at[0][0] + 0.01, s.at[0][1]);
    g.stroke();
  }
  return c;
}

/**
 * One photo: size and KB, passport photos, a signature, another background. The photo stands in the middle;
 * on computers the settings are at the right, on phones below it, one group at a time.
 */
export function PhotoStudio({ job, locale, T }: { job: Job; locale: Locale; T: PhotoText }) {
  const router = useRouter();
  const work = useHistory<Choice>(() => firstChoice(job, { w: 100, h: 100 }));
  const c = work.now;
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [cut, setCut] = useState<Cut>({ state: "idle", canvas: null });
  const [face, setFace] = useState<Box | null | "none">(null);
  const [finding, setFinding] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [kept, setKept] = useState<Kept<Saved> | null>(null);
  const [tab, setTab] = useState<Tab>(TABS[job][0]);
  const stageBox = useRef<HTMLElement>(null);
  /** Phones: the photo goes up under the header, so the settings have the rest of the screen. */
  const openTab = (v: Tab) => {
    setTab(v);
    const box = stageBox.current;
    if (box) window.scrollTo({ top: box.parentElement!.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(box).top), behavior: "smooth" });
  };
  const [brush, setBrush] = useState<Brush | null>(null);
  const [split, setSplit] = useState<number | null>(null);
  const [made, setMade] = useState<{ of: unknown; file: Made } | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  const kb = (bytes: number) => (bytes < 999_500 ? `${n(Math.max(1, Math.ceil(bytes / KB)))} KB` : `${n(Math.round(bytes / 100_000) / 10)} MB`);

  /** The face in the middle, at the size the rule asks for. */
  const centre = async (p: Photo, from?: Choice) => {
    const id = run.current;
    let f = face === "none" || from ? null : face;
    if (!f) {
      setFinding(true);
      f = await findFace(p.canvas).catch(() => null);
      setFinding(false);
      if (id !== run.current) return;
      setFace(f ?? "none");
    }
    if (f) {
      const at = f;
      work.set((x) => {
        const head = presetOf(x.preset)?.head ? x.preset : null;
        // A size without a rule of its own: a face as in a passport photo.
        return head ? placed(x, { w: p.canvas.width, h: p.canvas.height }, at) : { ...placed({ ...x, preset: "passport" }, { w: p.canvas.width, h: p.canvas.height }, at), preset: x.preset };
      }, "face");
    } else if (!from) toast(T.head.none);
  };

  /* ---- opening */
  const sign = job === "signature";
  const show = async (p: Photo, choice?: Choice) => {
    run.current++;
    atHand = p;
    setCut({ state: "idle", canvas: null });
    setFace(null);
    setBrush(null);
    setSplit(null);
    setMade(null);
    setKept(null);
    setPhoto(p);
    const own = { w: p.canvas.width, h: p.canvas.height };
    const ink = sign ? inkCanvas(p.canvas, choice?.ink ?? "black", choice?.strength ?? 50) : null;
    const first = choice ?? firstChoice(job, ink ? { w: ink.width, h: ink.height } : own);
    work.open(first);
    if (job === "passport" && !choice) void centre(p, first);
  };
  const add = async (files: FileList | File[] | null) => {
    const f = [...(files ?? [])].find(isPhoto);
    if (!f) return files?.length ? setError(T.drop.bad) : undefined;
    setError("");
    setOpening(true);
    try {
      const p = await openPhoto(f);
      await show(p);
      void keepPhoto(LAST, { file: p.file, name: f.name, state: { job, choice: null }, at: Date.now() });
    } catch {
      setError(T.drop.bad);
    }
    setOpening(false);
  };
  const reopen = async (k: Kept<Saved>) => {
    setOpening(true);
    try {
      const p = await openPhoto(new File([k.file], k.name, { type: k.file.type }));
      await show(p, k.state.job === job && k.state.choice ? k.state.choice : undefined);
    } catch {
      void forgetPhoto(LAST);
      setKept(null);
    }
    setOpening(false);
  };
  const first = useRef<() => void>(() => {});
  useEffect(() => {
    first.current = () => {
      const given = takeFiles().filter(isPhoto);
      if (given.length) void add(given);
      else if (atHand) void show(atHand);
      else void keptPhoto<Saved>(LAST).then((k) => k && setKept(k));
    };
  });
  useEffect(() => {
    // After the first paint: nothing here is known to the server.
    const id = window.setTimeout(() => first.current(), 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])];
      if (f.length) void add(f);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });
  // Kept for a day on this device: a closed page loses nothing.
  useEffect(() => {
    if (!photo) return;
    const id = window.setTimeout(() => void keepPhoto(LAST, { file: photo.file, name: `${photo.name}.jpg`, state: { job, choice: c } satisfies Saved, at: Date.now() }), 800);
    return () => window.clearTimeout(id);
  }, [photo, c, job]);

  /* ---- what is drawn */
  const inked = useMemo(() => (photo && sign ? inkCanvas(photo.canvas, c.ink, c.strength) : null), [photo, sign, c.ink, c.strength]);
  const whole = c.bg !== "keep" && !sign;
  const mended = useMemo(() => (photo && whole && cut.canvas ? mend(cut.canvas, photo.canvas, c.strokes) : null), [photo, whole, cut.canvas, c.strokes]);
  const src = inked ?? mended ?? photo?.canvas ?? null;
  const levels = useMemo(() => (src ? levelsOf(src) : null), [src]);
  const before = useMemo(() => (photo ? (sign ? levels : levelsOf(photo.canvas)) : null), [photo, sign, levels]);
  const look: Look = useMemo(() => ({ fill: c.bg === "none" ? null : c.bg === "keep" ? "#ffffff" : c.bg, light: c.light, contrast: c.contrast }), [c.bg, c.light, c.contrast]);
  const own = src && { w: src.width, h: src.height };
  const loose = c.bg !== "keep" || sign;
  const preset = presetOf(c.preset);

  /* ---- the person */
  const separate = async (p: Photo) => {
    const id = run.current;
    setCut({ state: "work", canvas: null });
    try {
      const canvas = await cutPerson(p.canvas);
      if (id === run.current) setCut({ state: canvas ? "ok" : "nobody", canvas });
    } catch {
      if (id === run.current) setCut({ state: "fail", canvas: null });
    }
  };
  useEffect(() => {
    if (photo && whole && cut.state === "idle") queueMicrotask(() => void separate(photo));
  }, [photo, whole, cut.state]);
  /* ---- the file */
  const type = c.bg === "none" && c.type === "jpg" ? "png" : c.type;
  const make = () => makeFile((size) => drawView(levels!, c.view, size, look), c.frame, { type, maxKb: c.maxKb, minKb: c.minKb, shrink: c.preset === "keep" });
  const waitingCut = whole && !cut.canvas;
  const key = useMemo(() => ({ levels, view: c.view, look, frame: c.frame, type, max: c.maxKb, min: c.minKb }), [levels, c.view, look, c.frame, type, c.maxKb, c.minKb]);
  const makeRef = useRef(make);
  useEffect(() => {
    makeRef.current = make;
  });
  useEffect(() => {
    if (!levels || waitingCut) return;
    let gone = false;
    const big = c.frame.w * c.frame.h > 2_000_000;
    const id = window.setTimeout(() => void makeRef.current().then((file) => !gone && setMade({ of: key, file }), () => {}), big ? 1100 : 450);
    return () => {
      gone = true;
      window.clearTimeout(id);
    };
  }, [key, levels, waitingCut, c.frame]);
  const fresh = made?.of === key ? made.file : null;
  const file = async () => fresh ?? (await make());
  const nameOf = (m: Made) => `${photo!.name}-${m.w}x${m.h}.${m.type}`;
  const save = async () => {
    if (!photo || busy || waitingCut) return;
    setBusy(true);
    try {
      const m = await file();
      setMade({ of: key, file: m });
      saveFile(m.blob, nameOf(m), m.blob.type);
      if (type === "webp" && m.type !== "webp") toast(T.save.webp);
    } catch {
      toast(T.save.fail);
    }
    setBusy(false);
  };
  const carry = async (to: TaskId) => {
    if (waitingCut) return;
    // The photo tools go on with the photo itself; others get what was made here.
    if (to.startsWith("photo/") && c.bg === "keep") return router.push(`/${locale}${taskPath(to)}`);
    setBusy(true);
    try {
      const m = to.startsWith("photo/") ? await makeFile((size) => drawView(levels!, c.view, size, look), c.frame, { type: c.bg === "none" ? "png" : "jpg" }) : await file();
      handFiles([new File([m.blob], nameOf(m), { type: m.blob.type })]);
      router.push(`/${locale}${taskPath(to)}`);
    } catch {
      toast(T.save.fail);
    }
    setBusy(false);
  };

  const keys = useRef<(e: globalThis.KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || !photo || document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      const act = k === "z" ? (e.shiftKey ? work.redo : work.undo) : k === "y" ? work.redo : k === "s" ? () => void save() : null;
      if (!act) return;
      e.preventDefault();
      act();
    };
  });
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const input = (
    <>
      <input ref={pick} type="file" accept={PHOTO_TYPES} hidden data-pick onChange={(e) => (void add(e.target.files), (e.target.value = ""))} />
      <input ref={camera} type="file" accept="image/*" capture={sign ? "environment" : "user"} hidden onChange={(e) => (void add(e.target.files), (e.target.value = ""))} />
    </>
  );
  const drop = { onDragOver: (e: React.DragEvent) => e.preventDefault(), onDrop: (e: React.DragEvent) => (e.preventDefault(), void add(e.dataTransfer.files)) };

  if (!photo || !levels || !before || !own)
    return (
      <div data-photo-studio={job} {...drop}>
        {input}
        <div className="grid min-h-[56dvh] place-items-center rounded-3xl border-2 border-dashed border-foreground/20 bg-card p-6 text-center">
          {opening ? (
            <p role="status" className="flex items-center gap-2 font-semibold"><Loader2 className="size-5 animate-spin" /> {T.drop.opening}</p>
          ) : (
            <div className="flex max-w-sm flex-col items-center gap-3">
              <span className="grid size-16 place-items-center rounded-2xl bg-muted"><ImageUp className="size-8 text-muted-foreground" /></span>
              <h2 className="text-lg font-bold">{sign ? T.drop.sign : T.drop.title}</h2>
              <p className="text-sm text-muted-foreground">{sign ? T.drop.signText : T.drop.text}</p>
              {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => pick.current?.click()} className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:opacity-90"><ImageUp className="size-5" /> {T.drop.pick}</button>
                <button type="button" onClick={() => camera.current?.click()} className={cn(softBtn, "h-12 lg:hidden")}><Camera className="size-5" /> {T.drop.camera}</button>
              </div>
              {kept && (
                <div className="mt-3 flex items-center gap-1 rounded-2xl border border-border p-1.5 pl-4 text-sm">
                  <span className="mr-2 text-muted-foreground">{T.drop.last}</span>
                  <button type="button" onClick={() => void reopen(kept)} className="h-10 rounded-xl bg-muted px-4 font-semibold hover:bg-foreground hover:text-background">{T.drop.open}</button>
                  <button type="button" onClick={() => (void forgetPhoto(LAST), setKept(null))} className="h-10 rounded-xl px-3 font-medium text-muted-foreground hover:text-danger">{T.drop.forget}</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );

  const set = (to: Partial<Choice>, tag?: string) => work.set((x) => ({ ...x, ...to }), tag);
  const faceBox = face === "none" ? null : face;
  const noInk = sign && !inked;
  const turn = () => work.set((x) => {
    const view = { ...x.view, turn: ((x.view.turn + 1) % 4) as 0 | 1 | 2 | 3 };
    if (x.preset === "keep") return { ...x, frame: { w: x.frame.h, h: x.frame.w }, view: wholeView(own, { w: x.frame.h, h: x.frame.w }, view) };
    return placed({ ...x, view }, own, faceBox);
  });
  const step = (by: number) => work.set((x) => ({ ...x, view: clampView({ ...x.view, span: x.view.span / by }, own, x.frame, loose) }), "zoom");
  const covered = Math.abs(c.view.span - coverView(own, c.frame, c.view).span) < 0.004;
  const headInfo = faceBox && preset?.head ? headNow(faceBox, c.view, own, c.frame) : null;
  const headSay = !headInfo || !preset?.head ? null : Math.abs(headInfo.off) > 0.06 ? "side" : headInfo.size < (preset.head.min ?? preset.head.size - 0.09) ? "small" : headInfo.size > (preset.head.max ?? preset.head.size + 0.09) ? "big" : headInfo.top < 0.02 ? "high" : headInfo.top > preset.head.top + 0.12 ? "low" : "good";

  const result = (
    <p data-result={fresh ? `${fresh.w}x${fresh.h} ${Math.ceil(fresh.blob.size / KB)}` : undefined} aria-live="polite" className={cn("flex min-w-0 items-center gap-1.5 text-sm font-semibold tabular-nums", fresh && !fresh.fits && "text-danger")}>
      {!fresh ? <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" /> : fresh.fits ? <Check className="size-4 shrink-0 text-success" /> : <CircleAlert className="size-4 shrink-0" />}
      <span className="truncate">{fresh ? `${n(fresh.w)}×${n(fresh.h)} · ${kb(fresh.blob.size)}` : `${n(c.frame.w)}×${n(c.frame.h)}`}{fresh && c.maxKb && fresh.fits ? <span className="font-normal text-muted-foreground"> · {fill(T.save.under, { max: n(c.maxKb) })}</span> : null}</span>
    </p>
  );
  const panels = {
    size: <SizePanel job={job} c={c} locale={locale} T={T} onPreset={(k) => work.set((x) => toPreset(x, k, own, faceBox))} onSize={(frame) => work.set((x) => placed({ ...x, preset: "custom", frame }, own, null), "size")} onSet={set} />,
    back: <BackPanel c={c} cut={cut.state} brush={brush} setBrush={(b) => (setSplit(null), setBrush(b))} onRetry={() => setCut({ state: "idle", canvas: null })} onSet={set} locale={locale} T={T} />,
    light: <LightPanel c={c} tilt={!sign} onSet={set} onTilt={(tilt) => work.set((x) => ({ ...x, view: clampView({ ...x.view, tilt }, own, x.frame, loose) }), "tilt")} locale={locale} T={T} />,
    ink: <InkPanel c={c} onSet={set} onInk={(to, tag) => work.set((x) => {
      const next = { ...x, ...to };
      const i = inkCanvas(photo.canvas, next.ink, next.strength);
      return i ? { ...next, view: { ...x.view, x: 0.5, y: 0.5, span: wholeView({ w: i.width, h: i.height }, x.frame).span } } : next;
    }, tag)} locale={locale} T={T} />,
    sheet: <SheetPanel mm={preset?.mm} name={photo.name} draw={(size) => drawView(levels, c.view, size, look)} off={waitingCut} locale={locale} T={T} />,
  };
  const also = NEXT[job];
  const ALSO = { "photo/background": [Palette, T.save.background], "photo/passport": [IdCard, T.save.passport], "photo/resize": [ImageDown, T.save.resize], "cv/make": [FileText, T.save.cv], "pdf/images-to-pdf": [Images, T.save.pdf] } as Partial<Record<TaskId, [typeof Palette, string]>>;

  return (
    <div data-photo-studio={job} data-ready {...drop}>
      {input}
      <div className="mb-3 flex items-center gap-1 rounded-2xl bg-card p-1.5 shadow-soft lg:mb-4">
        <button type="button" onClick={() => pick.current?.click()} aria-label={T.bar.change} title={T.bar.change} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 text-left hover:bg-muted lg:max-w-[38%] lg:flex-none">
          <ImageUp className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{photo.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{fill(T.save.from, { w: n(photo.from.w), h: n(photo.from.h), kb: kb(photo.bytes) })}</span>
          </span>
        </button>
        <span className="hidden flex-1 lg:block" />
        <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={T.bar.undo} title={`${T.bar.undo} (Ctrl+Z)`}><Undo2 className="size-5" /></button>
        <button type="button" className={iconBtn} disabled={!work.canRedo} onClick={work.redo} aria-label={T.bar.redo} title={`${T.bar.redo} (Ctrl+Y)`}><Redo2 className="size-5" /></button>
        {!sign && <button type="button" className={cn(iconBtn, "aria-pressed:bg-foreground aria-pressed:text-background")} aria-pressed={split !== null} onClick={() => (setBrush(null), setSplit(split === null ? 50 : null))} aria-label={T.bar.compare} title={T.bar.compare}><SplitSquareHorizontal className="size-5" /></button>}
        <div className="hidden pl-2 pr-1 lg:block">{result}</div>
        <button type="button" data-save disabled={busy || waitingCut || noInk} onClick={() => void save()} className="hidden h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 lg:inline-flex">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {T.save.button}
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4">
        {/* The photo */}
        <section ref={stageBox} className="z-20 max-lg:sticky max-lg:top-(--header-h) max-lg:-mx-4 max-lg:mb-3 max-lg:bg-(--canvas) max-lg:px-4 max-lg:pb-2">
          <div className="relative h-[36dvh] rounded-2xl bg-muted/70 p-3 lg:h-[calc(100dvh-var(--header-h)-15rem)] lg:min-h-80 lg:rounded-3xl lg:p-6">
            {noInk ? (
              <p role="alert" className="grid size-full place-items-center px-6 text-center text-sm font-medium leading-relaxed">{T.ink.none}</p>
            ) : (
              <Stage levels={levels} before={before} frame={c.frame} view={c.view} look={look} head={job === "background" ? undefined : preset?.head} crop={c.preset === "keep" && !brush} brush={brush} split={split} loose={loose} onView={(view, tag) => set({ view }, tag)} onFrame={(view, frame) => set({ view, frame })} onStroke={(s) => set({ strokes: [...c.strokes, s] })} T={T} />
            )}
            {(waitingCut && cut.state === "work") || finding || opening ? (
              <div role="status" className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-xl bg-background/95 p-3 text-sm shadow-lg">
                <Loader2 className="size-5 shrink-0 animate-spin" />
                <span className="leading-snug"><b className="block font-semibold">{opening ? T.drop.opening : finding ? T.stage.face : T.back.working}</b>{!opening && <span className="text-xs text-muted-foreground">{T.back.first}</span>}</span>
              </div>
            ) : null}
            {error && <p role="alert" className="absolute inset-x-3 top-3 rounded-xl bg-background/95 p-3 text-sm font-medium text-danger shadow-lg">{error}</p>}
          </div>
          {split !== null ? (
            <input type="range" min={0} max={100} value={split} aria-label={T.stage.split} onChange={(e) => setSplit(+e.target.value)} className="mt-2 h-11 w-full accent-foreground lg:h-9" />
          ) : brush ? (
            <div className="mt-2 flex min-h-11 items-center gap-2">
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">{T.back.fixText}</p>
              <button type="button" onClick={() => setBrush(null)} className={softBtn}><Check className="size-4" /> {T.bar.close2}</button>
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-center gap-0.5">
              <button type="button" className={iconBtn} onClick={() => step(1 / 1.12)} aria-label={T.stage.zoomOut} title={T.stage.zoomOut}><ZoomOut className="size-5" /></button>
              <button type="button" className={iconBtn} onClick={() => step(1.12)} aria-label={T.stage.zoomIn} title={T.stage.zoomIn}><ZoomIn className="size-5" /></button>
              <button type="button" className={iconBtn} onClick={turn} aria-label={T.stage.turn} title={T.stage.turn}><RotateCw className="size-5" /></button>
              {c.preset !== "keep" && <button type="button" className={iconBtn} onClick={() => set({ view: covered ? wholeView(own, c.frame, c.view) : coverView(own, c.frame, c.view) })} aria-label={covered ? T.stage.whole : T.stage.fill} title={covered ? T.stage.whole : T.stage.fill}><Maximize className="size-5" /></button>}
              {!sign && c.preset !== "keep" && <button type="button" disabled={finding} onClick={() => void centre(photo)} className="ml-1 inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold hover:bg-muted disabled:opacity-50 lg:h-9"><ScanFace className="size-4" /> {T.stage.face}</button>}
              {c.preset === "keep" && !sign && <span className="ml-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Crop className="size-4" /> {T.stage.crop}</span>}
            </div>
          )}
          {headSay && !brush && split === null && <p data-head={headSay} className={cn("mt-1 flex items-center justify-center gap-1.5 text-sm font-medium", headSay === "good" ? "text-success" : "text-muted-foreground")}>{headSay === "good" ? <Check className="size-4" /> : <CircleAlert className="size-4" />} {T.head[headSay]}</p>}
          <div className="mt-1 flex justify-center lg:hidden">{result}</div>
        </section>

        {/* The settings */}
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:flex lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:flex-col lg:rounded-3xl lg:bg-card lg:shadow-soft">
          <div role="tablist" className="hidden shrink-0 gap-1 border-b border-border p-2 lg:flex">
            {TABS[job].map((v) => (
              <button key={v} type="button" role="tab" data-tab={v} aria-selected={tab === v} onClick={() => setTab(v)} className="h-9 flex-1 rounded-xl px-1 text-sm font-semibold text-muted-foreground transition hover:bg-muted aria-selected:bg-foreground aria-selected:text-background">{T.tabs[v]}</button>
            ))}
          </div>
          <div className="max-lg:rounded-2xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-4">{panels[tab]}</div>
          {!noInk && (
            <div className="shrink-0 max-lg:mt-3 lg:border-t lg:border-border lg:p-3">
              <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">{T.save.also}</p>
              <div className="flex flex-wrap gap-2">
                {also.map((id) => {
                  const [Icon, name] = ALSO[id]!;
                  return <button key={id} type="button" disabled={busy || waitingCut} onClick={() => void carry(id)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium hover:bg-muted disabled:opacity-50 lg:min-h-9"><Icon className="size-4 text-muted-foreground" /> {name}</button>;
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Phones: the studio's own bar, in the place of the site's */}
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:h-16 lg:hidden" />
      <nav data-studio-bar aria-label={T.stage.label} style={{ gridTemplateColumns: `repeat(${TABS[job].length + 1}, minmax(0, 1fr))` }} className="fixed inset-x-0 bottom-0 z-40 grid border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {TABS[job].map((v) => {
          const Icon = TAB_ICON[v];
          return (
            <button key={v} type="button" data-tab={v} aria-pressed={tab === v} onClick={() => openTab(v)} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground">
              <Icon className="size-5" /> {T.tabs[v]}
            </button>
          );
        })}
        <button type="button" data-save disabled={busy || waitingCut || noInk} onClick={() => void save()} className="flex h-15 flex-col items-center justify-center gap-0.5 bg-primary text-xs font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />} {T.tabs.save}
        </button>
      </nav>
    </div>
  );
}

