"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import { ImageUp, Loader2, Trash2, Undo2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { blank, cutToInk, inkCanvas, openPhoto, PHOTO_TYPES, type Photo } from "@/lib/browser/photo-desk";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { photoText } from "@/lib/i18n/photo-studio";
import { MAX } from "@/lib/tools/cv/model";
import { strokePath, type Dot } from "@/lib/tools/cv/pen";
import type { Ink } from "@/lib/tools/photo/ink";

import { iconBtn, Slider, softBtn } from "../base/parts";
import { Choice } from "./controls";

const COLOR = { black: "#0c0c0e", blue: "#142e96" } as const;
/** The pad is drawn at this size whatever the screen, so a signature is as sharp from a phone as from a computer. */
const PAD = { w: 1200, h: 480 };

/** Small enough to live in the file: ink on nothing. */
function toUrl(c: HTMLCanvasElement): string {
  for (const side of [700, 520, 400, 300, 220]) {
    const k = Math.min(1, side / c.width, (side * 0.6) / c.height);
    const [out, g] = blank(c.width * k, c.height * k);
    g.drawImage(c, 0, 0, out.width, out.height);
    const url = out.toDataURL("image/png");
    if (url.length <= MAX.sign) return url;
  }
  return "";
}

function tilted(c: HTMLCanvasElement, deg: number): HTMLCanvasElement {
  if (!deg) return c;
  const a = (deg * Math.PI) / 180;
  const [s, k] = [Math.abs(Math.sin(a)), Math.abs(Math.cos(a))];
  const [out, g] = blank(c.width * k + c.height * s, c.width * s + c.height * k);
  g.translate(out.width / 2, out.height / 2);
  g.rotate(a);
  g.drawImage(c, -c.width / 2, -c.height / 2);
  return out;
}

/** A signature, drawn here or lifted off a photo of a paper. It stays on the device. */
export function SignEditor({ onDone, onClose, locale, T }: { onDone: (sign: string) => void; onClose: () => void; locale: Locale; T: CvText }) {
  const S = T.design.signer;
  const P = photoText(locale);
  const [tab, setTab] = useState<"draw" | "photo">("draw");
  const [strokes, setStrokes] = useState<Dot[][]>([]);
  const [ink, setInk] = useState<Ink>("black");
  const [thick, setThick] = useState(100);
  const [strength, setStrength] = useState(50);
  const [tilt, setTilt] = useState(0);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [state, setState] = useState<"" | "opening" | "bad">("");
  const pad = useRef<HTMLCanvasElement>(null);
  const seen = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const now = useRef<Dot[] | null>(null);
  const pen = tab === "draw" && ink === "own" ? "black" : ink;

  const paint = (list: Dot[][]) => {
    const c = pad.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = COLOR[pen === "blue" ? "blue" : "black"];
    for (const s of list) g.fill(new Path2D(strokePath(s, (7 * thick) / 100)));
  };
  const paintRef = useRef(paint);
  useEffect(() => {
    paintRef.current = paint;
    paint(strokes);
  });
  const spot = (e: { clientX: number; clientY: number; pressure: number; pointerType: string; timeStamp: number }): Dot => {
    const r = pad.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * PAD.w, y: ((e.clientY - r.top) / r.height) * PAD.h, t: e.timeStamp, p: e.pointerType === "pen" ? e.pressure : null };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button || now.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    now.current = [spot(e)];
    paintRef.current([...strokes, now.current]);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!now.current) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    now.current.push(...(all.length ? all : [e.nativeEvent]).map(spot));
    paintRef.current([...strokes, now.current]);
  };
  const up = () => {
    if (!now.current) return;
    const s = now.current;
    now.current = null;
    setStrokes((l) => [...l, s]);
  };

  /* ---- from a photo */
  const pick = async (f?: File) => {
    if (!f) return;
    setState("opening");
    try {
      setPhoto(await openPhoto(f));
      setState("");
    } catch {
      setState("bad");
    }
  };
  const lifted = useMemo(() => (photo ? inkCanvas(photo.canvas, ink, strength) : null), [photo, ink, strength]);
  const straight = useMemo(() => (lifted ? tilted(lifted, tilt) : null), [lifted, tilt]);
  useEffect(() => {
    const c = seen.current;
    if (!c || !straight) return;
    c.width = straight.width;
    c.height = straight.height;
    c.getContext("2d")!.drawImage(straight, 0, 0);
  }, [straight, tab]);

  const ready = tab === "draw" ? strokes.length > 0 : !!straight;
  const save = () => {
    const c = tab === "draw" ? pad.current && cutToInk(pad.current) : straight && (cutToInk(straight) ?? straight);
    const url = c ? toUrl(c) : "";
    if (url) onDone(url);
  };
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  return (
    <Overlay open onClose={onClose} side="bottom" title={S.title} closeLabel={S.cancel} z={90} className="lg:w-[40rem]"
      footer={
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-xs leading-snug text-muted-foreground">{S.note}</p>
          <button type="button" onClick={onClose} className={softBtn}>{S.cancel}</button>
          <button type="button" data-sign-save disabled={!ready} onClick={save} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 lg:h-10">{S.save}</button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 p-4">
        <div role="group" aria-label={S.title} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["draw", "photo"] as const).map((x) => <button key={x} type="button" data-sign-tab={x} aria-pressed={tab === x} onClick={() => setTab(x)} className="min-h-10 rounded-lg text-sm font-semibold text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-soft">{S.tabs[x]}</button>)}
        </div>
        {tab === "draw" ? (
          <>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-white">
              <canvas ref={pad} width={PAD.w} height={PAD.h} data-sign-pad role="img" aria-label={S.pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="block aspect-[5/2] w-full cursor-crosshair touch-none" />
              <span aria-hidden className="pointer-events-none absolute inset-x-8 bottom-[22%] border-b border-dashed border-zinc-300" />
              {!strokes.length && <p aria-hidden className="pointer-events-none absolute inset-x-4 top-4 text-center text-sm text-zinc-500">{S.pad}</p>}
              <span className="absolute right-1 top-1 flex text-zinc-600 [&>button:hover]:bg-zinc-100 [&>button:hover]:text-zinc-900 [&>button]:text-zinc-600">
                <button type="button" className={iconBtn} disabled={!strokes.length} onClick={() => setStrokes((l) => l.slice(0, -1))} aria-label={S.undo} title={S.undo}><Undo2 className="size-4" /></button>
                <button type="button" className={iconBtn} disabled={!strokes.length} onClick={() => setStrokes([])} aria-label={S.clear} title={S.clear}><Trash2 className="size-4" /></button>
              </span>
            </div>
            <Choice label={S.colour} data="data-ink" value={pen} options={[["black", S.inks.black], ["blue", S.inks.blue]]} onChange={setInk} />
            <Slider label={S.thick} value={thick} range={[50, 220]} step={10} rest={100} shown={`${n(thick)}%`} onChange={setThick} reset={P.light.reset} />
          </>
        ) : (
          <>
            <input ref={file} data-sign-photo type="file" accept={PHOTO_TYPES} className="sr-only" tabIndex={-1} aria-label={S.pick} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void pick(f); }} />
            {photo && straight ? (
              <canvas ref={seen} role="img" aria-label={S.title} className="mx-auto block max-h-56 w-full rounded-2xl border border-border bg-white object-contain p-3" />
            ) : null}
            {state === "opening" && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" /> {P.drop.opening}</p>}
            {(state === "bad" || (photo && !lifted)) && <p role="alert" className="text-sm font-medium text-danger">{state === "bad" ? P.drop.bad : S.none}</p>}
            <button type="button" onClick={() => file.current?.click()} className={softBtn}><ImageUp className="size-4" /> {S.pick}</button>
            {!photo && <p className="text-sm leading-relaxed text-muted-foreground">{S.pickText}</p>}
            {photo && (
              <>
                <Choice label={S.colour} data="data-ink" value={ink} options={[["black", S.inks.black], ["blue", S.inks.blue], ["own", S.inks.own]]} onChange={setInk} />
                <Slider label={S.strength} value={strength} range={[0, 100]} step={5} rest={50} shown={n(strength)} onChange={setStrength} reset={P.light.reset} />
                <Slider label={S.tilt} value={tilt} range={[-45, 45]} rest={0} shown={`${n(tilt)}°`} onChange={setTilt} reset={P.light.reset} />
              </>
            )}
          </>
        )}
      </div>
    </Overlay>
  );
}
