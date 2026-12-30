"use client";

import { useRef } from "react";

import { Camera, Pencil, PenLine, Trash2 } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { PHOTO_TYPES } from "@/lib/browser/photo-desk";
import { PHOTO_SHAPES, PHOTO_SIZE, type Doc, type Look } from "@/lib/tools/cv/model";
import { RANGE, RATIOS, type SignLook } from "@/lib/tools/cv/style";
import { lookOf } from "@/lib/tools/cv/templates";
import { cn } from "@/lib/utils";

import { field, fill, iconBtn, Slider, softBtn } from "../base/parts";
import { Choice, Colour, Group, Tick } from "./controls";
import { forgetOriginal } from "./photo-editor";
import type { Change } from "./write";

const SMALL = cn(softBtn, "h-11 px-3 lg:h-9 lg:text-xs");

/** The photo with its frame, and the signature. */
export function PhotoPanel({ doc, change, set, onPhoto, onSign, onDeclare, locale, T }: { doc: Doc; change: Change; set: (to: Partial<Look>, tag?: string) => void; /** Opens the editor, with a new file or with the photo that is there. */ onPhoto: (file?: File) => void; onSign: () => void; onDeclare: () => void; locale: Locale; T: CvText }) {
  const D = T.design;
  const l = doc.look;
  const p = doc.person;
  const file = useRef<HTMLInputElement>(null);
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: 1 }).format(v);
  const sign = (to: Partial<SignLook>, tag?: string) => set({ sign: { ...l.sign, ...to } }, tag && `sign.${tag}`);
  const has = doc.kind === "letter" || doc.sections.some((s) => s.kind === "sign" && !s.hidden);
  return (
    <div className="flex flex-col gap-3">
      {doc.kind !== "letter" && (
        <Group title={T.sheet.photo}>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => (p.photo ? onPhoto() : file.current?.click())} aria-label={p.photo ? D.photo.edit : D.photo.add} className="grid h-22 w-18 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-foreground/25 bg-muted/40 text-muted-foreground hover:bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.photo ? <img src={p.photo} alt="" className="size-full object-cover" /> : <Camera className="size-6" />}
            </button>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {p.photo ? (
                <>
                  <button type="button" data-photo-edit onClick={() => onPhoto()} className={cn(SMALL, "border-foreground bg-foreground text-background hover:bg-foreground/90")}><Pencil className="size-4" /> {D.photo.edit}</button>
                  <button type="button" onClick={() => file.current?.click()} className={SMALL}>{D.photo.change}</button>
                  <button type="button" onClick={() => { void forgetOriginal(doc); change((d) => ({ ...d, person: { ...d.person, photo: "" } })); }} aria-label={D.photo.remove} title={D.photo.remove} className={cn(iconBtn, "hover:text-danger")}><Trash2 className="size-4" /></button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => file.current?.click()} className={SMALL}>{D.photo.add}</button>
                  <p className="text-xs leading-relaxed text-muted-foreground">{D.photo.none}</p>
                </>
              )}
            </div>
            <input ref={file} data-cv-photo type="file" accept={PHOTO_TYPES} className="sr-only" tabIndex={-1} aria-label={D.photo.add} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPhoto(f); }} />
          </div>
          <Choice label={D.photo.shape} data="data-shape" value={l.photo} options={PHOTO_SHAPES.map((x) => [x, T.sheet.shapes[x]] as const)} onChange={(photo) => set({ photo })} />
          {l.photo !== "none" && (
            <>
              {l.photo !== "circle" && !(l.photo === "auto" && lookOf(doc).round) && <Choice label={D.photo.ratio} data="data-ratio" value={l.ratio} options={RATIOS.map((x) => [x, D.photo.ratios[x]] as const)} onChange={(ratio) => set({ ratio })} />}
              <Slider label={D.photo.size} value={l.photoSize} range={PHOTO_SIZE} step={5} rest={100} shown={`${n(l.photoSize)}%`} onChange={(photoSize) => set({ photoSize }, "photo")} reset={D.reset} />
              <Slider label={D.photo.ring} value={l.ring} range={RANGE.ring} step={2} rest={0} shown={l.ring ? fill(D.photo.mm, { n: n(l.ring / 10) }) : D.photo.ringNo} onChange={(ring) => set({ ring }, "ring")} reset={D.reset} />
              {l.ring > 0 && <Colour label={D.photo.ringColor} value={l.ringColor} first={l.color || lookOf(doc).color} onChange={(ringColor, tag) => set({ ringColor }, tag && "ringColor")} T={T} />}
            </>
          )}
        </Group>
      )}
      <Group title={D.sign.title}>
        {p.sign && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.sign} alt={D.sign.title} className="h-20 w-full rounded-xl border border-border bg-white object-contain p-2" />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" data-sign-edit onClick={onSign} className={cn(SMALL, !p.sign && "border-foreground bg-foreground text-background hover:bg-foreground/90")}><PenLine className="size-4" /> {p.sign ? D.sign.edit : D.sign.add}</button>
          {p.sign && <button type="button" onClick={() => change((d) => ({ ...d, person: { ...d.person, sign: "" } }))} aria-label={D.sign.remove} title={D.sign.remove} className={cn(iconBtn, "hover:text-danger")}><Trash2 className="size-4" /></button>}
        </div>
        {!p.sign && <p className="text-xs leading-relaxed text-muted-foreground">{D.sign.none}</p>}
        {!has && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 p-2 pl-3 text-xs">
            <p className="min-w-0 flex-1">{D.sign.need}</p>
            <button type="button" onClick={onDeclare} className={cn(SMALL, "bg-card")}>{D.sign.needAdd}</button>
          </div>
        )}
        {p.sign && <Slider label={D.sign.size} value={l.sign.size} range={RANGE.sign} step={5} rest={100} shown={`${n(l.sign.size)}%`} onChange={(size) => sign({ size }, "size")} reset={D.reset} />}
        {doc.kind !== "letter" && has && (
          <>
            <Choice label={D.sign.side} data="data-sign-side" value={l.sign.side} options={(["left", "center", "right"] as const).map((x) => [x, D.aligns[x]] as const)} onChange={(side) => sign({ side })} />
            <Tick label={D.sign.line} on={l.sign.line} onChange={(line) => sign({ line })} />
            <label className="flex flex-col gap-1 text-sm font-medium text-muted-foreground lg:text-xs">{D.sign.label}<input value={l.sign.label} maxLength={60} placeholder={doc.lang === "bn" ? "স্বাক্ষর" : "Signature"} onChange={(e) => sign({ label: e.target.value }, "label")} className={field} /></label>
          </>
        )}
      </Group>
    </div>
  );
}
