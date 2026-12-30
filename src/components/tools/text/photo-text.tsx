"use client";

/* eslint-disable @next/next/no-img-element -- pictures of this device, never on a server */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Camera, Copy, Download, ImagePlus, Loader2, PenLine, RefreshCw, RotateCw, Trash2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { handOver, takeFiles } from "@/lib/browser/draft";
import { preparePage, readOnDevice, type OcrPage } from "@/lib/browser/ocr";
import { closeFiles, NeedPassword, openFile, PDF_TYPES, pagePicture } from "@/lib/browser/pdf-desk";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { transform } from "@/lib/tools/text";
import { cn, href } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { fill, iconBtn, softBtn } from "../base/parts";
import { card, copyText, SaveText, toggle } from "./parts";

type Shot = { id: string; name: string; url: string; turn: number; read?: OcrPage & { blur: boolean }; text: string; failed?: boolean };
const MOST = 20;
/** Under this the photo is too blurred to read well. */
const SOFT = 12;

const pictureOf = async (s: Shot) => {
  const img = new Image();
  img.src = s.url;
  await img.decode();
  const flat = s.turn % 180 === 0;
  const c = document.createElement("canvas");
  c.width = flat ? img.naturalWidth : img.naturalHeight;
  c.height = flat ? img.naturalHeight : img.naturalWidth;
  const g = c.getContext("2d")!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((s.turn * Math.PI) / 180);
  g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return c;
};

/** The words out of photos of printed pages, read on this device. */
export function PhotoText({ locale, L }: { locale: Locale; L: TextStudioText }) {
  const P = L.ph;
  const router = useRouter();
  const [shots, setShots] = useState<Shot[]>([]);
  const [step, setStep] = useState<{ id: string; step: "load" | "read"; pct: number } | null>(null);
  const [opening, setOpening] = useState(false);
  const [join, setJoin] = useState(false);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const n = (v: number) => formatNumber(v, locale);
  const running = useRef(false);
  const stopped = useRef(false);
  const list = useRef(shots);
  useEffect(() => {
    list.current = shots;
  }, [shots]);
  const patch = (id: string, p: Partial<Shot>) => setShots((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)));

  /** Reads what is waiting, one page after another. */
  const run = async (first: Shot[]) => {
    stopped.current = false;
    if (running.current) return;
    running.current = true;
    let queue = first;
    while (queue.length && !stopped.current) {
      const s = queue[0];
      try {
        const c = await pictureOf(s);
        const blur = preparePage(c).sharp < SOFT;
        const read = await readOnDevice(c, (x) => setStep({ id: s.id, ...x }));
        if (!stopped.current) patch(s.id, { read: { ...read, blur }, text: read.text, failed: false });
      } catch {
        patch(s.id, { failed: true });
        toast(P.failed);
        break;
      }
      // What was added, turned or taken away meanwhile.
      await new Promise((r) => setTimeout(r, 0));
      queue = list.current.filter((x) => !x.read && !x.failed);
    }
    running.current = false;
    setStep(null);
  };
  const take = async (files: File[]) => {
    if (!files.length) return;
    setOpening(true);
    const fresh: Shot[] = [];
    for (const f of files) {
      try {
        const { source, pages } = await openFile(f);
        for (const p of pages) {
          if (list.current.length + fresh.length >= MOST) {
            toast(P.tooMany);
            break;
          }
          fresh.push({ id: p.id, name: source.name, url: await pagePicture(source.id, p.n, 2200), turn: 0, text: "" });
        }
        closeFiles();
      } catch (e) {
        toast(e instanceof NeedPassword ? P.locked : P.bad);
      }
    }
    setOpening(false);
    setShots((l) => [...l, ...fresh]);
    list.current = [...list.current, ...fresh];
    void run(list.current.filter((x) => !x.read && !x.failed));
  };
  const first = useRef(take);
  useEffect(() => {
    first.current = take;
  });
  useEffect(() => {
    const t = setTimeout(() => void first.current(takeFiles("image/")), 0);
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length) return;
      e.preventDefault();
      void first.current(files);
    };
    window.addEventListener("paste", paste);
    return () => {
      clearTimeout(t);
      stopped.current = true;
      window.removeEventListener("paste", paste);
    };
  }, []);
  const again = (s: Shot, turn = 0) => {
    const next = { ...s, turn: (s.turn + turn) % 360, read: undefined, failed: false, text: "" };
    list.current = list.current.map((x) => (x.id === s.id ? next : x));
    setShots(list.current);
    void run([next]);
  };
  const clear = async () => {
    if (!(await confirmNow({ title: P.clearAsk, confirmLabel: L.clear }, locale))) return;
    stopped.current = true;
    for (const s of list.current) URL.revokeObjectURL(s.url);
    list.current = [];
    setShots([]);
  };
  const text = shots.map((s) => (join ? s.text.split(/\n\s*\n/).map((x) => transform(x, "lines")).join("\n\n") : s.text).trim()).filter(Boolean).join("\n\n");
  const at = step ? shots.findIndex((s) => s.id === step.id) : -1;
  const files = (
    <>
      <input ref={input} type="file" accept={PDF_TYPES} multiple hidden data-photos onChange={(e) => (void take([...(e.target.files ?? [])]), (e.target.value = ""))} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void take([...(e.target.files ?? [])]), (e.target.value = ""))} />
    </>
  );
  const drop = {
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => (e.preventDefault(), void take([...e.dataTransfer.files])),
  };
  const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold";
  if (!shots.length)
    return (
      <section data-photo-text {...drop} className={cn(card, "flex flex-col items-center gap-4 px-5 py-10 text-center sm:py-14")}>
        {files}
        <div className="flex w-full max-w-md flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" disabled={opening} onClick={() => input.current?.click()} className={cn(btn, "bg-primary text-primary-foreground")}>{opening ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />} {P.choose}</button>
          <button type="button" disabled={opening} onClick={() => camera.current?.click()} className={cn(btn, "border border-border hover:bg-muted lg:hidden")}><Camera className="size-5" /> {P.camera}</button>
        </div>
        <p className="max-w-lg leading-relaxed">{P.hint}</p>
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">{P.device}</p>
      </section>
    );
  return (
    <div data-photo-text {...drop}>
      {files}
      <div className={cn(card, "mb-3 flex flex-wrap items-center gap-2 p-2.5 lg:mb-4")}>
        <button type="button" disabled={opening || shots.length >= MOST} onClick={() => input.current?.click()} className={softBtn}>{opening ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {P.more}</button>
        <button type="button" disabled={opening || shots.length >= MOST} onClick={() => camera.current?.click()} className={cn(softBtn, "lg:hidden")}><Camera className="size-4" /> {P.camera}</button>
        <label className={cn(toggle, "px-1")}><input type="checkbox" className="size-4 accent-foreground" checked={join} onChange={(e) => setJoin(e.target.checked)} /> {P.join}</label>
        <span className="ml-auto flex gap-2 max-lg:hidden">
          <button type="button" disabled={!text} onClick={() => copyText(text, L)} className={softBtn}><Copy className="size-4" /> {L.copy}</button>
          <button type="button" disabled={!text} onClick={() => (handOver("text", { text }), router.push(href(locale, "/tools/text/count")))} className={softBtn}><PenLine className="size-4" /> {L.toEditor}</button>
          <button type="button" data-save-text disabled={!text} onClick={() => setSaving(true)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"><Download className="size-4" /> {L.save}</button>
        </span>
        <button type="button" className={cn(iconBtn, "max-lg:ml-auto")} onClick={() => void clear()} aria-label={L.clear} title={L.clear}><Trash2 className="size-5" /></button>
      </div>
      {step && (
        <div role="status" className={cn(card, "mb-3 flex items-center gap-3 p-3 pl-5 text-sm font-medium lg:mb-4")}>
          <Loader2 className="size-5 shrink-0 animate-spin" />
          <span className="min-w-0 flex-1 tabular-nums">{step.step === "load" ? fill(P.loading, { n: n(step.pct) }) : fill(P.reading, { a: n(at + 1), b: n(shots.length), n: n(step.pct) })}</span>
          <button type="button" className={iconBtn} onClick={() => (stopped.current = true)} aria-label={P.stop} title={P.stop}><X className="size-5" /></button>
        </div>
      )}
      <ol className="flex flex-col gap-3 lg:gap-4">
        {shots.map((s, i) => (
          <li key={s.id} data-shot className={cn(card, "grid gap-3 p-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-4")}>
            <div className="flex min-w-0 flex-col gap-2 max-sm:flex-row">
              <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:h-60 sm:w-full"><img src={s.url} alt={fill(P.page, { n: n(i + 1) })} style={{ rotate: `${s.turn}deg` }} className="max-h-full max-w-full object-contain" /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{fill(P.page, { n: n(i + 1) })} <span className="font-normal text-muted-foreground">· {s.name}</span></p>
                <div className="flex">
                  <button type="button" className={iconBtn} disabled={!!step} onClick={() => again(s, 90)} aria-label={P.turn} title={P.turn}><RotateCw className="size-5" /></button>
                  <button type="button" className={iconBtn} disabled={!!step} onClick={() => again(s)} aria-label={P.again} title={P.again}><RefreshCw className="size-5" /></button>
                  <button type="button" className={iconBtn} disabled={step?.id === s.id} onClick={() => (URL.revokeObjectURL(s.url), setShots((l) => l.filter((x) => x.id !== s.id)))} aria-label={P.remove} title={P.remove}><Trash2 className="size-5" /></button>
                </div>
              </div>
            </div>
            <div className="min-w-0">
              {s.read ? (
                <>
                  <p className="mb-1.5 flex flex-wrap gap-x-3 text-sm">
                    <span className={cn("font-semibold tabular-nums", s.read.sure >= 80 ? "text-success" : "")}>{s.text ? fill(P.sure, { n: n(s.read.sure) }) : P.none}</span>
                    {(s.read.blur || !s.text) && <span className="text-muted-foreground">{P.blur}</span>}
                    {!!s.read.doubtful.length && <span className="text-muted-foreground">{P.check}: {s.read.doubtful.join(", ")}</span>}
                  </p>
                  <textarea data-read value={s.text} onChange={(e) => patch(s.id, { text: e.target.value })} aria-label={`${P.result} ${n(i + 1)}`} className="min-h-52 w-full resize-y rounded-2xl border border-border bg-background p-4 text-base leading-relaxed outline-none focus:border-foreground/40" />
                </>
              ) : (
                <p className="grid min-h-24 place-items-center rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{s.failed ? P.failed : step?.id === s.id ? `${n(step.pct)}%` : P.waiting}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <StudioFoot label={L.save}>
        <span className="grid grid-cols-2">
          <button type="button" disabled={!text} onClick={() => copyText(text, L)} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium disabled:opacity-40"><Copy className="size-5" /> {L.copy}</button>
          <button type="button" disabled={!text} onClick={() => (handOver("text", { text }), router.push(href(locale, "/tools/text/count")))} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium disabled:opacity-40"><PenLine className="size-5" /> {L.toEditor}</button>
        </span>
        <button type="button" disabled={!text} onClick={() => setSaving(true)} className={footBtn}><Download className="size-5" /> {L.save}</button>
      </StudioFoot>
      <SaveText open={saving} onClose={() => setSaving(false)} L={L} name="" text={text} />
    </div>
  );
}
