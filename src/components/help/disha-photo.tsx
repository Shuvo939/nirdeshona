"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type ChangeEvent } from "react";

import { Camera, FileText, Images, Plus, RotateCw, ScanText, TriangleAlert } from "@/components/icons";
import { CropBox } from "@/components/photo/crop-box";
import { Overlay } from "@/components/ui/sheet";
import { preparePage } from "@/lib/browser/ocr";
import { photoOf, type Photo } from "@/lib/browser/photo";
import { cut, toCanvas, turned, WHOLE, type Box } from "@/lib/browser/picture";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { photoText } from "@/lib/i18n/photo";
import type { DeskTool } from "@/lib/study/tools";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import { cn } from "@/lib/utils";

const PhotoDialog = dynamic(() => import("@/components/photo/photo-dialog").then((m) => m.PhotoDialog), { ssr: false });

type Pic = { canvas: HTMLCanvasElement; url: string; box: Box; soft: boolean };
/** Sharpness below which a page is likely too blurry (as in photo-dialog). */
const SOFT = 12;
const picOf = (canvas: HTMLCanvasElement): Pic => ({ canvas, url: canvas.toDataURL("image/jpeg", 0.8), box: WHOLE, soft: preparePage(canvas).sharp < SOFT });

/** What "+" opens besides files; a PDF has its own line above. */
const TOOLS_HERE = ["writing", "quiz", "coach", "planner"] as const satisfies readonly DeskTool[];

/**
 * "+" beside Disha's box: a photo for the teacher (taken or chosen, then cut, turned and checked for blur
 * before it costs anything), or only the words of a photo or PDF, read on this device for free.
 * Then a PDF, and the study tools, which open beside the talk.
 */
export function DishaAttach({ locale, photos, room, onPhoto, onText, onPdf, onTool, onBad }: { locale: Locale; /** Signed in: the teacher can look at a photo. */ photos: boolean; room: number; onPhoto: (p: Photo) => void; onText: (text: string) => void; onPdf: (file: File) => void; onTool: (tool: DeskTool) => void; onBad: () => void }) {
  const T = dishaText(locale);
  const P = photoText(locale);
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState(false);
  const [pic, setPic] = useState<Pic | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const pdf = useRef<HTMLInputElement>(null);
  const taken = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const c = await toCanvas(f);
    if (c) setPic(picOf(c));
    else onBad();
  };
  const item = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-muted";
  const soft = "inline-flex h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-border/70";
  return (
    <div className="relative">
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden data-disha-file="camera" onChange={taken} />
      <input ref={gallery} type="file" accept="image/*" hidden data-disha-file="gallery" onChange={taken} />
      <input
        ref={pdf}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        data-disha-file="pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onPdf(f);
        }}
      />
      <button type="button" onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu} aria-label={T.attach.open} title={T.attach.open} className="grid size-11 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-muted/70 active:scale-95">
        <Plus className={cn("size-5 transition", menu && "rotate-45")} />
      </button>
      {menu && (
        <>
          <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
          <ul role="menu" onClick={() => setMenu(false)} className="animate-menu-in nd-scroll-thin absolute bottom-full left-0 z-20 mb-2 max-h-[min(26rem,60dvh)] w-64 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-float">
            {photos && (
              <>
                <li>
                  <button type="button" role="menuitem" onClick={() => camera.current?.click()} className={item}>
                    <Camera className="size-[18px] shrink-0" /> {T.attach.camera}
                  </button>
                </li>
                <li>
                  <button type="button" role="menuitem" onClick={() => gallery.current?.click()} className={item}>
                    <Images className="size-[18px] shrink-0" /> {T.attach.gallery}
                  </button>
                </li>
              </>
            )}
            <li>
              <button type="button" role="menuitem" onClick={() => pdf.current?.click()} className={item}>
                <FileText className="size-[18px] shrink-0" /> {T.attach.pdf}
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={() => setText(true)} className={item}>
                <ScanText className="size-[18px] shrink-0" />
                <span>
                  {T.attach.text}
                  <span className="block text-xs font-normal text-muted-foreground">{T.attach.textNote}</span>
                </span>
              </button>
            </li>
            <li role="separator" className="mx-3 my-1.5 border-t border-border" />
            {TOOLS_HERE.map((k) => (
              <li key={k}>
                <button type="button" role="menuitem" onClick={() => onTool(k)} className={cn(item, "pl-2")}>
                  <ToolIcon tool={k} className="size-7 rounded-lg" /> {T.desk.names[k]}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {text && <PhotoDialog lang={locale} ai hand={false} max={room} onClose={() => setText(false)} onText={(t) => (setText(false), onText(t))} />}
      <Overlay
        open={!!pic}
        onClose={() => setPic(null)}
        side="center"
        title={T.picture.title}
        closeLabel={P.close}
        z={130}
        footer={
          pic && (
            <button
              type="button"
              onClick={() => {
                onPhoto(photoOf(cut(pic.canvas, pic.box)));
                setPic(null);
              }}
              className="h-12 w-full rounded-full bg-foreground font-semibold text-background"
            >
              {T.picture.use}
            </button>
          )
        }
      >
        {pic && (
          <div className="flex flex-col gap-3 p-4">
            <p className="text-sm text-muted-foreground">{T.picture.hint}</p>
            {pic.soft && (
              <p role="alert" className="flex items-start gap-2 rounded-2xl bg-warning-soft px-3.5 py-2.5 text-sm">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {T.picture.blurry}
              </p>
            )}
            <CropBox url={pic.url} ratio={pic.canvas.width / pic.canvas.height} box={pic.box} onChange={(box) => setPic({ ...pic, box })} label={P.corner} n={(v) => formatNumber(v, locale)} />
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className={soft} onClick={() => setPic(picOf(turned(pic.canvas)))}>
                <RotateCw className="size-4" /> {T.picture.rotate}
              </button>
              <button type="button" className={soft} onClick={() => camera.current?.click()}>
                <Camera className="size-4" /> {T.picture.again}
              </button>
            </div>
          </div>
        )}
      </Overlay>
    </div>
  );
}
