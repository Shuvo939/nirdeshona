"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { toast } from "@/components/community/toast";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Copy, ImagePlus, Layers, Loader2, PenLine, TextCursorInput, Trash2, Undo2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { pagePicture, pictureItem, wordsItem } from "@/lib/browser/pdf-desk";
import { blank, cutToInk, inkCanvas, openPhoto, PHOTO_TYPES } from "@/lib/browser/photo-desk";
import type { Locale } from "@/lib/i18n/config";
import type { PdfText } from "@/lib/i18n/pdf-studio";
import { onAll, pageId, type Desk, type Item, type Source } from "@/lib/tools/pdf/model";
import { INKS } from "@/lib/tools/photo/ink";
import { cn } from "@/lib/utils";

import { chip, field, fill, iconBtn, Slider, softBtn } from "../base/parts";
import { itemPlace, shape, Sheet } from "./page-grid";

const COLOURS = { black: "#111111", blue: `rgb(${INKS.blue.join(",")})`, red: "#b91c1c" } as const;
/** The signature of this visit, for the next page or file. It is never stored: others may use this device too. */
let mine: Item | null = null;

/** Words, a date, a tick, a signature or a picture put on a page, moved and sized by hand. */
export function PageWriter({ desk, sources, open, onOpen, onItems, onAllPages, onUndo, onClose, locale, T }: { desk: Desk; sources: Map<string, Source>; /** The page that is open. */ open: string | null; onOpen: (id: string) => void; onItems: (page: string, to: (items: Item[]) => Item[], tag?: string) => void; onAllPages: (to: Desk["pages"]) => void; onUndo: (() => void) | null; onClose: () => void; locale: Locale; T: PdfText }) {
  const P = T.put;
  const at = desk.pages.findIndex((p) => p.id === open);
  const page = desk.pages[at];
  const [picture, setPicture] = useState<{ key: string; url: string } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const drag = useRef<{ id: string; x: number; y: number; from: Item; grow: boolean; key: string } | null>(null);
  const key = page ? `${page.src}:${page.n}` : "";
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);

  const src = page?.src;
  const pn = page?.n;
  useEffect(() => {
    if (!src || pn === undefined) return;
    let gone = false;
    let url = "";
    pagePicture(src, pn).then((u) => (gone ? URL.revokeObjectURL(u) : setPicture({ key: `${src}:${pn}`, url: (url = u) })), () => {});
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, pn]);
  if (!page) return null;

  const image = sources.get(page.src)?.kind === "image";
  const s = shape(page, desk, image);
  const items = page.items ?? [];
  const now = items.find((i) => i.id === chosen) ?? null;
  const change = (id: string, to: (i: Item) => Item, tag?: string) => onItems(page.id, (all) => all.map((i) => (i.id === id ? to(i) : i)), tag);
  const put = (i: Item) => {
    onItems(page.id, (all) => [...all, i]);
    setChosen(i.id);
  };
  const say = (text: string, pick = false, em = 0.026) => {
    put(wordsItem(text, COLOURS.black, em, { ...wordsItem(" ", "", em), y: 0.15 + (items.length % 9) * 0.08 }));
    if (pick) window.setTimeout(() => words.current?.select(), 60);
  };
  const today = () => {
    const d = new Date();
    const p = (v: number, l = 2) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { minimumIntegerDigits: l, useGrouping: false }).format(v);
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${p(d.getFullYear(), 4)}`;
  };
  const drop = (id: string) => {
    onItems(page.id, (all) => all.filter((i) => i.id !== id));
    setChosen(null);
  };
  const grow = (i: Item, k: number): Item => {
    const size = Math.min(1.4, Math.max(0.015, i.size * k));
    return { ...i, size, ...(i.text && { text: { ...i.text, em: (i.text.em * size) / i.size } }) };
  };
  const go = (by: number) => {
    setChosen(null);
    onOpen(desk.pages[at + by].id);
  };
  const addPicture = async (f?: File) => {
    if (!f) return;
    try {
      const { canvas } = await openPhoto(f);
      const k = Math.min(1, 1200 / Math.max(canvas.width, canvas.height));
      const [c, g] = blank(canvas.width * k, canvas.height * k);
      g.drawImage(canvas, 0, 0, c.width, c.height);
      // A logo may have nothing behind it: only a PNG keeps that.
      put(pictureItem(c, 0.3, /png|webp|gif|svg/i.test(f.type)));
    } catch {
      toast(fill(T.drop.bad, { name: f.name }));
    }
  };

  const down = (e: PointerEvent, i: Item, bigger: boolean) => {
    if (e.button) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setChosen(i.id);
    drag.current = { id: i.id, x: e.clientX, y: e.clientY, from: i, grow: bigger, key: `put${e.timeStamp}` };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    const r = box.current?.getBoundingClientRect();
    if (!d || !r) return;
    if (d.grow) {
      // Its middle stays where it is; the finger's way from there is the size.
      const [cx, cy] = [r.left + d.from.x * r.width, r.top + d.from.y * r.height];
      const k = Math.hypot(e.clientX - cx, e.clientY - cy) / Math.max(12, Math.hypot(d.x - cx, d.y - cy));
      return change(d.id, () => grow(d.from, k), d.key);
    }
    const hold = (v: number) => Math.min(1, Math.max(0, v));
    change(d.id, (i) => ({ ...i, x: hold(d.from.x + (e.clientX - d.x) / r.width), y: hold(d.from.y + (e.clientY - d.y) / r.height) }), d.key);
  };
  const up = () => (drag.current = null);
  const keys = (e: KeyboardEvent, i: Item) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (by) {
      e.preventDefault();
      const step = e.shiftKey ? 0.04 : 0.005;
      change(i.id, (v) => ({ ...v, x: Math.min(1, Math.max(0, v.x + by[0] * step)), y: Math.min(1, Math.max(0, v.y + by[1] * step)) }), `key${i.id}`);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      drop(i.id);
    } else if (e.key === "+" || e.key === "-") change(i.id, (v) => grow(v, e.key === "+" ? 1.08 : 1 / 1.08), `key${i.id}`);
  };

  const tool = "flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground";
  return (
    <>
      <Overlay
        open
        onClose={onClose}
        side="full"
        title={P.title}
        closeLabel={T.bar.close}
        className="md:w-[min(64rem,calc(100%-2rem))]"
        bodyClassName="flex flex-col"
        footer={
          <div className="flex flex-col gap-2">
            {now ? (
              <div data-item-tools className="flex flex-col gap-2">
                {now.text && (
                  <div className="flex items-center gap-2">
                    <textarea ref={words} data-item-words rows={Math.min(3, now.text.say.split("\n").length)} aria-label={P.words} placeholder={P.words} maxLength={600} value={now.text.say} onChange={(e) => change(now.id, (i) => wordsItem(e.target.value, i.text!.colour, i.text!.em, i), `say${now.id}`)} className={cn(field, "resize-none")} />
                    {(Object.keys(COLOURS) as (keyof typeof COLOURS)[]).map((c) => (
                      <button key={c} type="button" aria-label={P.colours[c]} aria-pressed={now.text!.colour === COLOURS[c]} onClick={() => change(now.id, (i) => wordsItem(i.text!.say, COLOURS[c], i.text!.em, i))} className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-transparent aria-pressed:border-foreground"><span className="size-6 rounded-full ring-1 ring-white/40" style={{ background: COLOURS[c] }} /></button>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <div className="mr-auto min-w-0 flex-1 px-1 sm:max-w-64">
                    <Slider label={P.size} value={Math.round(now.size * 100)} rest={Math.round(now.size * 100)} range={[2, 140]} shown={`${n(Math.round(now.size * 100))}%`} onChange={(v) => change(now.id, (i) => grow(i, v / 100 / i.size), `size${now.id}`)} reset={T.stamp.reset} />
                  </div>
                  {desk.pages.length > 1 && <button type="button" onClick={() => (onAllPages(onAll(desk.pages, now)), toast(P.allDone))} aria-label={P.all} title={P.all} className={cn(iconBtn, "sm:flex sm:w-auto sm:gap-2 sm:px-3 lg:w-auto")}><Layers className="size-5 shrink-0" /> <span className="text-sm font-medium max-sm:sr-only">{P.all}</span></button>}
                  <button type="button" onClick={() => put({ ...now, id: pageId(), x: Math.min(0.95, now.x + 0.04), y: Math.min(0.97, now.y + 0.04) })} aria-label={T.pages.copy} title={T.pages.copy} className={iconBtn}><Copy className="size-5" /></button>
                  <button type="button" onClick={() => drop(now.id)} aria-label={P.drop} title={P.drop} className={cn(iconBtn, "hover:text-danger")}><Trash2 className="size-5" /></button>
                  <button type="button" data-item-ok onClick={() => setChosen(null)} className={cn(chip, "ml-1 border-foreground font-semibold")}><Check className="size-4" /> {P.ok}</button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-1 sm:mx-auto sm:w-[30rem]">
                <button type="button" data-put="text" onClick={() => say(P.sample, true)} className={tool}><TextCursorInput className="size-5" /> {P.text}</button>
                <button type="button" data-put="sign" onClick={() => (mine ? put({ ...mine, id: pageId() }) : setSigning(true))} className={tool}><PenLine className="size-5" /> {P.sign}</button>
                <button type="button" data-put="date" onClick={() => say(today())} className={tool}><CalendarDays className="size-5" /> {P.date}</button>
                <button type="button" data-put="tick" onClick={() => say("✓", false, 0.05)} className={tool}><Check className="size-5" /> {P.tick}</button>
                <button type="button" data-put="picture" onClick={() => pick.current?.click()} className={tool}><ImagePlus className="size-5" /> {P.picture}</button>
              </div>
            )}
          </div>
        }
      >
        <input ref={pick} type="file" hidden data-put-pick accept={PHOTO_TYPES} onChange={(e) => (void addPicture(e.target.files?.[0]), (e.target.value = ""))} />
        <div className="flex shrink-0 items-center gap-1 px-3 pt-2 text-sm">
          <button type="button" className={iconBtn} disabled={!at} onClick={() => go(-1)} aria-label={P.before}><ChevronLeft className="size-5" /></button>
          <span className="tabular-nums" aria-live="polite">{fill(T.pages.page, { n: `${n(at + 1)} / ${n(desk.pages.length)}` })}</span>
          <button type="button" className={iconBtn} disabled={at === desk.pages.length - 1} onClick={() => go(1)} aria-label={P.after}><ChevronRight className="size-5" /></button>
          {mine && !now && <button type="button" onClick={() => setSigning(true)} className="ml-auto h-11 rounded-xl px-3 font-medium text-muted-foreground hover:bg-muted hover:text-foreground lg:h-9">{P.other}</button>}
          <button type="button" className={cn(iconBtn, (!mine || now) && "ml-auto")} disabled={!onUndo} onClick={() => onUndo?.()} aria-label={T.bar.undo} title={T.bar.undo}><Undo2 className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 p-3 sm:p-4" onPointerDown={() => setChosen(null)}>
          <div className="relative grid size-full min-h-64 place-items-center [container-type:size]">
            <div ref={box} data-writer={at} className="relative touch-none select-none" style={{ width: `min(100cqw, 100cqh * ${s.w / s.h})` }}>
              <Sheet page={page} desk={desk} image={image} place={at} url={picture?.key === key ? picture.url : null} wait={!!page.src} style={{ width: "100%" }} />
              {items.map((i) => (
                <div key={i.id} className={cn("absolute", chosen === i.id && "z-10")} style={itemPlace(i, s)}>
                  <button
                    type="button"
                    data-item={i.text ? "text" : "image"}
                    aria-pressed={chosen === i.id}
                    aria-label={i.text ? i.text.say : P.picture}
                    onPointerDown={(e) => down(e, i, false)}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    onFocus={() => setChosen(i.id)}
                    onKeyDown={(e) => keys(e, i)}
                    // Small marks are still easy to take hold of.
                    className="absolute inset-0 cursor-move touch-none outline-offset-4 before:absolute before:-inset-3 aria-pressed:outline-2 aria-pressed:outline-dashed aria-pressed:outline-sky-600"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- made on this device */}
                    <img src={i.data} alt="" draggable={false} className="size-full max-w-none" />
                  </button>
                  {chosen === i.id && <span data-grow onPointerDown={(e) => down(e, i, true)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="absolute -bottom-6 -right-6 grid size-11 cursor-nwse-resize touch-none place-items-center"><span className="size-4 rounded-full border-2 border-white bg-sky-600 shadow" /></span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Overlay>
      <SignPad open={signing} onClose={() => setSigning(false)} onDone={(c) => (setSigning(false), (mine = { ...pictureItem(c, Math.min(0.32, (0.12 * c.width) / c.height)), x: 0.76, y: 0.86 }), put({ ...mine, id: pageId() }))} T={T} />
    </>
  );
}

type Line = { x: number; y: number }[];
/** A place to sign with a finger, or a photo of a signature on paper. */
function SignPad({ open, onClose, onDone, T }: { open: boolean; onClose: () => void; onDone: (c: HTMLCanvasElement) => void; T: PdfText }) {
  const P = T.put;
  const [lines, setLines] = useState<Line[]>([]);
  const [ink, setInk] = useState<"black" | "blue">("black");
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const live = useRef(false);
  const spot = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 600, y: ((e.clientY - r.top) / r.height) * 260 };
  };
  const done = () => {
    const k = 3;
    const [c, g] = blank(600 * k, 260 * k);
    g.scale(k, k);
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = COLOURS[ink];
    for (const l of lines) g.stroke(new Path2D(path(l)));
    const cut = cutToInk(c);
    if (!cut) return toast(P.empty);
    setLines([]);
    onDone(cut);
  };
  const photo = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      const cut = inkCanvas((await openPhoto(f)).canvas, ink, 50);
      if (cut) onDone(cut);
      else toast(P.noInk);
    } catch {
      toast(fill(T.drop.bad, { name: f.name }));
    }
    setBusy(false);
  };
  return (
    <Overlay open={open} onClose={onClose} side="bottom" title={P.signTitle} closeLabel={T.bar.close} footer={
      <div className="flex gap-2">
        <button type="button" onClick={() => setLines([])} disabled={!lines.length} className={softBtn}>{P.clear}</button>
        <button type="button" data-sign-ok onClick={done} disabled={!lines.length} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 lg:h-10"><Check className="size-4" /> {P.use}</button>
      </div>
    }>
      <div className="flex flex-col gap-3 p-4">
        <input ref={pick} type="file" hidden data-sign-pick accept={PHOTO_TYPES} onChange={(e) => (void photo(e.target.files?.[0]), (e.target.value = ""))} />
        <svg
          data-sign-pad
          viewBox="0 0 600 260"
          role="img"
          aria-label={P.signHere}
          className="w-full cursor-crosshair touch-none rounded-2xl border border-border bg-white"
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            live.current = true;
            const p = spot(e);
            setLines((l) => [...l, [p, { x: p.x + 0.1, y: p.y }]]);
          }}
          onPointerMove={(e) => {
            if (!live.current) return;
            const p = spot(e);
            setLines((l) => [...l.slice(0, -1), [...l.at(-1)!, p]]);
          }}
          onPointerUp={() => (live.current = false)}
          onPointerCancel={() => (live.current = false)}
        >
          <line x1="40" x2="560" y1="205" y2="205" stroke="#d4d4d4" strokeDasharray="6 6" />
          {!lines.length && <text x="300" y="140" textAnchor="middle" fontSize="22" fill="#a3a3a3">{P.signHere}</text>}
          {lines.map((l, i) => <path key={i} d={path(l)} fill="none" stroke={COLOURS[ink]} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />)}
        </svg>
        <div className="flex flex-wrap items-center gap-2">
          {(["black", "blue"] as const).map((c) => <button key={c} type="button" aria-pressed={ink === c} onClick={() => setInk(c)} className={chip}><span className="size-3.5 rounded-full ring-1 ring-white/50" style={{ background: COLOURS[c] }} /> {P.colours[c]}</button>)}
          <button type="button" onClick={() => pick.current?.click()} disabled={busy} className={chip}>{busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {P.fromPhoto}</button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{P.honest}</p>
      </div>
    </Overlay>
  );
}
/** A soft line through the middles between the points. */
function path(l: Line): string {
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(l[0].x)},${f(l[0].y)}`;
  for (let i = 1; i < l.length - 1; i++) d += `Q${f(l[i].x)},${f(l[i].y)} ${f((l[i].x + l[i + 1].x) / 2)},${f((l[i].y + l[i + 1].y) / 2)}`;
  return `${d}L${f(l.at(-1)!.x)},${f(l.at(-1)!.y)}`;
}
