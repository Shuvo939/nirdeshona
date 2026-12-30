"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Eraser, Loader2, Maximize, Redo2, RotateCw, ScanFace, Shrink, Undo2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { cutPerson, drawView, findFace, forgetPhoto, keepPhoto, keptPhoto, levelsOf, mend, openPhoto, type Look, type Photo, type Stroke } from "@/lib/browser/photo-desk";
import { useHistory } from "@/lib/browser/history";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { photoText } from "@/lib/i18n/photo-studio";
import { MAX, type Doc } from "@/lib/tools/cv/model";
import { RATIO, RATIOS, type Ratio } from "@/lib/tools/cv/style";
import { lookOf } from "@/lib/tools/cv/templates";
import type { Box } from "@/lib/tools/photo/face";
import { clampView, coverView, faceView, spans, turned, wholeView, type Size, type View } from "@/lib/tools/photo/view";
import { cn } from "@/lib/utils";

import { chip, iconBtn, Slider, softBtn } from "../base/parts";
import { Stage, type Brush } from "../photo/stage";
import { Choice } from "./controls";

type Work = { view: View; ratio: Ratio; bg: string; light: number; contrast: number; colour: number; strokes: Stroke[] };
type Cut = { state: "idle" | "work" | "ok" | "fail" | "nobody"; canvas: HTMLCanvasElement | null };
/** 25 mm at about 480 dots an inch. */
const WIDE = 480;
const frameOf = (r: Ratio, round: boolean): Size => ({ w: WIDE, h: Math.round(WIDE * (round ? 1 : RATIO[r])) });
const KEY = (d: Doc) => `cv-${d.id}`;
/** The photo as it came stays on the device as long as a CV is worked on, so a crop can be changed later. */
const DAYS = 180;
export const keepOriginal = (d: Doc, file: File) => keepPhoto(KEY(d), { file, name: file.name, state: null, at: Date.now() });
const keepWork = (d: Doc, photo: Photo, state: Work) => keepPhoto(KEY(d), { file: photo.file, name: `${photo.name}.jpg`, state, at: Date.now() });
export const forgetOriginal = (d: Doc) => forgetPhoto(KEY(d));
const BACKS = ["#ffffff", "#e0f2fe", "#2563eb", "#e5e7eb", "#f5f5f4", "#1f2937"];
const flat: Work = { view: { x: 0.5, y: 0.5, span: 1, turn: 0, tilt: 0 }, ratio: "usual", bg: "keep", light: 0, contrast: 0, colour: 0, strokes: [] };

/** Crop, turn, straighten, background, light: the CV's photo, with nothing sent anywhere. `file`: a new one; else the one that is there. */
export function PhotoEditor({ doc, file, onDone, onClose, locale, T }: { doc: Doc; file: File | null; onDone: (photo: string, ratio: Ratio) => void; onClose: () => void; locale: Locale; T: CvText }) {
  const E = T.design.editor;
  const P = photoText(locale);
  const round = doc.look.photo === "circle" || (doc.look.photo === "auto" && !!lookOf(doc).round);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [state, setState] = useState<"opening" | "ready" | "bad">("opening");
  const [small, setSmall] = useState(false);
  const work = useHistory<Work>(() => ({ ...flat, ratio: doc.look.ratio }));
  const c = work.now;
  const [tab, setTab] = useState<"cut" | "back" | "light">("cut");
  const [cut, setCut] = useState<Cut>({ state: "idle", canvas: null });
  const [brush, setBrush] = useState<Brush | null>(null);
  const [noFace, setNoFace] = useState(false);
  const [busy, setBusy] = useState(false);
  const face = useRef<Box | null>(null);
  const alive = useRef(true);
  const frame = frameOf(c.ratio, round);
  const box = photo && { w: photo.canvas.width, h: photo.canvas.height };
  const set = (to: Partial<Work>, tag?: string) => work.set((w) => ({ ...w, ...to }), tag);

  const open = work.open;
  const [from] = useState({ doc, file });
  useEffect(() => {
    alive.current = true;
    let gone = false;
    const start = async () => {
      const kept = from.file ? null : await keptPhoto<Work>(KEY(from.doc), DAYS);
      let source = from.file ?? (kept && new File([kept.file], kept.name, { type: kept.file.type }));
      if (!source) {
        source = new File([await (await fetch(from.doc.person.photo)).blob()], "photo.jpg", { type: "image/jpeg" });
        if (!gone) setSmall(true);
      }
      const p = await openPhoto(source);
      if (gone) return;
      const size = { w: p.canvas.width, h: p.canvas.height };
      const first = frameOf(from.doc.look.ratio, round);
      // A face stands a little above the middle.
      const usual = clampView({ ...coverView(size, first), y: 0.42 }, size, first);
      setPhoto(p);
      open(kept?.state?.view ? { ...flat, ...kept.state, ratio: from.doc.look.ratio, view: clampView(kept.state.view, size, first, kept.state.bg !== "keep") } : { ...flat, ratio: from.doc.look.ratio, view: usual });
      setState("ready");
    };
    start().catch(() => !gone && setState("bad"));
    return () => {
      gone = true;
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the photo it was opened with
  }, []);

  const separate = async (p: Photo) => {
    setCut({ state: "work", canvas: null });
    try {
      const canvas = await cutPerson(p.canvas);
      if (alive.current) setCut({ state: canvas ? "ok" : "nobody", canvas });
    } catch {
      if (alive.current) setCut({ state: "fail", canvas: null });
    }
  };
  const away = c.bg !== "keep";
  useEffect(() => {
    if (photo && away && cut.state === "idle") queueMicrotask(() => void separate(photo));
  }, [photo, away, cut.state]);

  const mended = useMemo(() => (photo && away && cut.canvas ? mend(cut.canvas, photo.canvas, c.strokes) : null), [photo, away, cut.canvas, c.strokes]);
  const src = mended ?? photo?.canvas ?? null;
  const levels = useMemo(() => (src ? levelsOf(src) : null), [src]);
  const look: Look = useMemo(() => ({ fill: away ? c.bg : "#ffffff", light: c.light, contrast: c.contrast, colour: c.colour }), [away, c.bg, c.light, c.contrast, c.colour]);

  const reframe = (ratio: Ratio) => box && set({ ratio, view: clampView(c.view, box, frameOf(ratio, round), away) });
  const turn = () => box && set({ view: coverView(box, frame, { turn: ((c.view.turn + 1) % 4) as View["turn"], tilt: 0 }) });
  const middle = async () => {
    if (!photo || !box) return;
    setNoFace(false);
    face.current ??= await findFace(photo.canvas).catch(() => null);
    if (!alive.current) return;
    if (!face.current) return setNoFace(true);
    set({ view: faceView(face.current, box, frame, { size: 0.62, top: 0.12 }, { turn: 0, tilt: c.view.tilt }, away) });
  };
  const zoom = () => {
    if (!box) return 100;
    return Math.round((spans(turned(box, 0), frame, c.view.tilt).cover / c.view.span) * 100);
  };

  const save = async () => {
    if (!photo || !levels || busy) return;
    setBusy(true);
    const out = drawView(levels, c.view, frame, { ...look, fill: look.fill ?? "#ffffff" });
    let url = "";
    for (const q of [0.92, 0.85, 0.75, 0.6, 0.45]) {
      url = out.toDataURL("image/jpeg", q);
      if (url.length <= MAX.photo) break;
    }
    if (!small) await keepWork(from.doc, photo, c);
    onDone(url, c.ratio);
  };

  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  const B = P.back;
  return (
    <Overlay open onClose={onClose} side="full" title={E.title} closeLabel={E.cancel} z={90} className="md:w-[min(60rem,calc(100%-2rem))]" bodyClassName="flex flex-col md:flex-row md:overflow-hidden"
      footer={
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-xs leading-snug text-muted-foreground">{small ? E.old : E.note}</p>
          <button type="button" onClick={onClose} className={softBtn}>{E.cancel}</button>
          <button type="button" data-photo-save disabled={state !== "ready" || busy || (away && !cut.canvas)} onClick={() => void save()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 lg:h-10">{busy && <Loader2 className="size-4 animate-spin" />} {E.save}</button>
        </div>
      }
    >
      <div className="flex min-h-0 shrink-0 flex-col bg-muted/50 p-3 md:flex-1 md:shrink">
        <div className="relative h-[42dvh] md:h-auto md:min-h-0 md:flex-1" data-photo-stage={state}>
          {state === "bad" && <p role="alert" className="grid h-full place-items-center p-6 text-center text-sm font-medium text-danger">{P.drop.bad}</p>}
          {state === "opening" && <p role="status" className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" /> {P.drop.opening}</p>}
          {levels && photo && state === "ready" && (
            <Stage levels={levels} before={levels} frame={frame} view={c.view} look={look} crop={false} brush={tab === "back" && away && cut.canvas ? brush : null} split={null} loose={away} onView={(view, tag) => set({ view }, tag)} onFrame={() => {}} onStroke={(s) => set({ strokes: [...c.strokes, s] })} T={P} />
          )}
          {cut.state === "work" && <p role="status" className="absolute inset-x-0 bottom-2 mx-auto flex w-fit items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-medium text-background"><Loader2 className="size-4 animate-spin" /> {B.working}</p>}
        </div>
        <div className="mt-2 flex items-center justify-center gap-1">
          <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={E.undo} title={E.undo}><Undo2 className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!work.canRedo} onClick={work.redo} aria-label={E.redo} title={E.redo}><Redo2 className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!photo} onClick={turn} aria-label={E.turn} title={E.turn}><RotateCw className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!photo} onClick={() => box && set({ view: coverView(box, frame, c.view) })} aria-label={E.fill} title={E.fill}><Maximize className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!photo || !away} onClick={() => box && set({ view: wholeView(box, frame, c.view) })} aria-label={E.whole} title={E.whole}><Shrink className="size-5" /></button>
          <button type="button" className={iconBtn} disabled={!photo} onClick={() => void middle()} aria-label={E.face} title={E.face}><ScanFace className="size-5" /></button>
        </div>
        {noFace && <p role="alert" className="text-center text-xs text-muted-foreground">{E.noFace}</p>}
      </div>
      <div className="flex min-h-0 flex-col gap-4 border-border p-4 md:w-80 md:overflow-y-auto md:border-l">
        <div role="group" aria-label={E.title} className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {(["cut", "back", "light"] as const).map((x) => <button key={x} type="button" data-photo-tab={x} aria-pressed={tab === x} onClick={() => (setTab(x), setBrush(null))} className="min-h-10 rounded-lg text-sm font-semibold text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-soft lg:min-h-9 lg:text-xs">{E.tabs[x]}</button>)}
        </div>
        {tab === "cut" && (
          <>
            {!round && <Choice label={T.design.photo.ratio} data="data-editor-ratio" value={c.ratio} options={RATIOS.map((x) => [x, T.design.photo.ratios[x]] as const)} onChange={reframe} />}
            <Slider label={E.zoom} value={Math.min(400, Math.max(away ? 40 : 100, zoom()))} range={[away ? 40 : 100, 400]} rest={100} shown={`${n(zoom())}%`} onChange={(z) => box && set({ view: clampView({ ...c.view, span: spans(turned(box, 0), frame, c.view.tilt).cover / (z / 100) }, box, frame, away) }, "zoom")} reset={P.light.reset} />
            <Slider label={E.tilt} value={c.view.tilt} range={[-20, 20]} step={0.5} rest={0} shown={`${n(c.view.tilt)}°`} onChange={(tilt) => box && set({ view: clampView({ ...c.view, tilt }, box, frame, away) }, "tilt")} reset={P.light.reset} />
          </>
        )}
        {tab === "back" && (
          <>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!away} onClick={() => box && set({ bg: "keep", view: clampView(c.view, box, frame) })} className={chip}>{B.keep}</button>
              {BACKS.map((x, i) => <button key={x} type="button" aria-pressed={c.bg === x} aria-label={`${B.title} ${n(i + 1)}`} data-photo-back={x} onClick={() => set({ bg: x })} className="size-11 rounded-full border-2 border-transparent p-1 aria-pressed:border-foreground lg:size-9"><span className="block size-full rounded-full border border-black/15" style={{ background: x }} /></button>)}
              <label title={B.own} className="relative size-11 cursor-pointer rounded-full p-1 lg:size-9"><span aria-hidden className="block size-full rounded-full bg-[conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)]" /><input type="color" aria-label={B.own} value={away ? c.bg : "#ffffff"} onChange={(e) => set({ bg: e.target.value }, "bg")} className="absolute inset-0 size-full cursor-pointer opacity-0" /></label>
            </div>
            {!away && <p className="text-xs leading-relaxed text-muted-foreground">{B.first}</p>}
            {(cut.state === "fail" || cut.state === "nobody") && away && <div role="alert" className="flex flex-col items-start gap-2 text-sm text-danger">{cut.state === "fail" ? B.fail : B.nobody}<button type="button" onClick={() => setCut({ state: "idle", canvas: null })} className={cn(softBtn, "text-foreground")}>{B.again}</button></div>}
            {away && cut.canvas && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold">{B.fix}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" aria-pressed={brush?.keep === false} onClick={() => setBrush(brush?.keep === false ? null : { keep: false, size: brush?.size ?? 0.08 })} className={chip}><Eraser className="size-4" /> {B.eraseBrush}</button>
                  <button type="button" aria-pressed={brush?.keep === true} onClick={() => setBrush(brush?.keep ? null : { keep: true, size: brush?.size ?? 0.08 })} className={chip}>{B.keepBrush}</button>
                </div>
                {brush && <Slider label={B.brush} value={Math.round(brush.size * 100)} range={[2, 25]} rest={8} shown={n(Math.round(brush.size * 100))} onChange={(v) => setBrush({ ...brush, size: v / 100 })} reset={P.light.reset} />}
                {brush && <p className="text-xs text-muted-foreground">{B.fixText}</p>}
              </div>
            )}
          </>
        )}
        {tab === "light" && (
          <>
            {([["light", P.light.light], ["contrast", P.light.contrast], ["colour", E.colour]] as const).map(([k, label]) => <Slider key={k} label={label} value={c[k]} range={[-50, 50]} rest={0} shown={n(c[k])} onChange={(v) => set({ [k]: v }, k)} reset={P.light.reset} />)}
            <button type="button" data-photo-grey aria-pressed={c.colour === -50} onClick={() => set({ colour: c.colour === -50 ? 0 : -50 })} className={cn(chip, "self-start")}>{E.grey}</button>
          </>
        )}
      </div>
    </Overlay>
  );
}
