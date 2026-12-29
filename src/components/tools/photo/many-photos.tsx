"use client";

import { useEffect, useRef, useState } from "react";

import { Check, CircleAlert, Download, FileArchive, ImageUp, Images, Loader2, Plus, X } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { takeFiles } from "@/lib/browser/draft";
import { drawView, isPhoto, levelsOf, makeFile, openPhoto, PHOTO_TYPES, type FileType, type Made } from "@/lib/browser/photo-desk";
import { saveFile, zip } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { PhotoText } from "@/lib/i18n/photo-studio";
import { KB } from "@/lib/tools/photo/kb";
import { wholeView } from "@/lib/tools/photo/view";
import { cn } from "@/lib/utils";

import { chip, fill, iconBtn, softBtn } from "../base/parts";
import { Group, Kind, Limit } from "./panels";

type Row = { id: number; file: File; state: "wait" | "work" | "ok" | "bad"; made?: Made; /** A small picture of the result. */ thumb?: string };
type How = { type: FileType | "same"; side: number | null; maxKb: number | null };
const MOST = 50;
const SIDES = [1080, 1600, 2048];

/** Many photos in one go: another kind of file, smaller, lighter. One after the other, so a phone keeps up. */
export function ManyPhotos({ start, locale, T }: { start: "convert" | "many"; locale: Locale; T: PhotoText }) {
  const M = T.many;
  const [rows, setRows] = useState<Row[]>([]);
  const [how, setHow] = useState<How>(start === "convert" ? { type: "jpg", side: null, maxKb: null } : { type: "same", side: 1600, maxKb: 200 });
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const next = useRef(0);
  const stop = useRef(false);
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: 1 }).format(v);
  const kb = (b: number) => (b < 999_500 ? `${n(Math.max(1, Math.round(b / KB)))} KB` : `${n(b / 1_000_000)} MB`);

  const add = (files: Iterable<File> | null) => {
    const good = [...(files ?? [])].filter(isPhoto);
    if (!good.length) return;
    setRows((r) => {
      if (r.length + good.length > MOST) toast(M.full);
      return [...r, ...good.slice(0, MOST - r.length).map((file) => ({ id: next.current++, file, state: "wait" as const }))];
    });
  };
  const addRef = useRef(add);
  useEffect(() => {
    const id = window.setTimeout(() => addRef.current(takeFiles()), 0);
    return () => window.clearTimeout(id);
  }, []);
  const change = (to: Partial<How>) => {
    setHow((h) => ({ ...h, ...to }));
    setRows((r) => r.map((x) => (x.state === "bad" ? x : { id: x.id, file: x.file, state: "wait" })));
  };
  const put = (id: number, to: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...to } : x)));

  const typeOf = (f: File): FileType => (how.type !== "same" ? how.type : f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg");
  const run = async () => {
    setRunning(true);
    stop.current = false;
    const list = rows.filter((r) => r.state !== "ok");
    for (const [i, r] of list.entries()) {
      if (stop.current) break;
      setAt(i + 1);
      put(r.id, { state: "work" });
      try {
        const p = await openPhoto(r.file);
        const levels = levelsOf(p.canvas);
        const own = { w: p.canvas.width, h: p.canvas.height };
        const k = how.side ? Math.min(1, how.side / Math.max(own.w, own.h)) : 1;
        const size = { w: Math.max(1, Math.round(own.w * k)), h: Math.max(1, Math.round(own.h * k)) };
        const type = typeOf(r.file);
        const draw = (s: typeof size) => drawView(levels, wholeView(own, own), s, { fill: type === "jpg" ? "#ffffff" : null, light: 0, contrast: 0 });
        let made = await makeFile(draw, size, { type, maxKb: how.maxKb, shrink: true });
        // Nothing gained by drawing it again: the file it was is the better one.
        if (made.type === (r.file.type === "image/png" ? "png" : r.file.type === "image/webp" ? "webp" : r.file.type === "image/jpeg" ? "jpg" : "") && k === 1 && p.from.w === own.w && made.blob.size >= r.file.size) made = { ...made, blob: r.file, fits: !how.maxKb || r.file.size <= how.maxKb * KB };
        const t = Math.min(1, 96 / Math.min(size.w, size.h));
        put(r.id, { state: "ok", made, thumb: draw({ w: Math.round(size.w * t), h: Math.round(size.h * t) }).toDataURL("image/webp", 0.7) });
      } catch {
        put(r.id, { state: "bad" });
      }
      // A breath for the page between two photos.
      await new Promise((ok) => setTimeout(ok, 20));
    }
    setRunning(false);
  };
  const done = rows.filter((r) => r.made);
  const names = () => {
    const used = new Map<string, number>();
    return done.map((r) => {
      const base = r.file.name.replace(/\.[^.]+$/, "") || "photo";
      const c = used.get(base) ?? 0;
      used.set(base, c + 1);
      return `${base}${c ? `-${c + 1}` : ""}.${r.made!.type}`;
    });
  };
  const all = async () => {
    const name = names();
    if (done.length === 1) return saveFile(done[0].made!.blob, name[0], done[0].made!.blob.type);
    const data = await Promise.all(done.map(async (r, i) => ({ name: name[i], data: new Uint8Array(await r.made!.blob.arrayBuffer()) })));
    saveFile(zip(data), "photos.zip", "application/zip");
  };
  const from = done.reduce((s, r) => s + r.file.size, 0);
  const to = done.reduce((s, r) => s + r.made!.blob.size, 0);
  const less = (a: number, b: number) => fill(b < a ? M.saved : M.grew, { from: kb(a), to: kb(b), p: n(Math.round((1 - b / a) * 100)) });
  const left = rows.filter((r) => r.state === "wait").length;
  const main = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60";
  const action = running ? (
    <button type="button" onClick={() => (stop.current = true)} className={main}><Loader2 className="size-5 animate-spin" /> {fill(M.working, { i: n(at), n: n(left + at) })} · {M.stop}</button>
  ) : left || !done.length ? (
    <button type="button" disabled={!left} onClick={() => void run()} className={main} data-run><Images className="size-5" /> {fill(M.start, { n: n(left) })}</button>
  ) : (
    <button type="button" onClick={() => void all()} className={main} data-all><FileArchive className="size-5" /> {done.length === 1 ? M.one : M.all}</button>
  );

  return (
    <div data-many onDragOver={(e) => e.preventDefault()} onDrop={(e) => (e.preventDefault(), add(e.dataTransfer.files))} className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-4">
      <input ref={pick} type="file" accept={PHOTO_TYPES} multiple hidden onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
      {!rows.length ? (
        <button type="button" onClick={() => pick.current?.click()} className="flex min-h-[44dvh] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-foreground/20 bg-card p-6 text-center hover:bg-muted/50">
          <span className="grid size-16 place-items-center rounded-2xl bg-muted"><ImageUp className="size-8 text-muted-foreground" /></span>
          <span className="text-lg font-bold">{M.title}</span>
          <span className="text-sm text-muted-foreground">{T.drop.text}. {M.text}</span>
          <span className="mt-2 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground">{T.drop.pick}</span>
        </button>
      ) : (
        <section className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
          <div className="mb-2 flex items-center gap-2">
            <button type="button" disabled={running || rows.length >= MOST} onClick={() => pick.current?.click()} className={softBtn}><Plus className="size-4" /> {M.add}</button>
            <button type="button" disabled={running} onClick={() => setRows([])} className="h-11 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 lg:h-10">{M.clear}</button>
            {done.length > 1 && <p className="ml-auto text-right text-sm font-semibold text-success max-sm:hidden">{less(from, to)}</p>}
          </div>
          <ul className="flex flex-col gap-1">
            {rows.map((r) => (
              <li key={r.id} data-row={r.state} className="flex items-center gap-3 rounded-2xl p-1.5 hover:bg-muted/60">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- made on this device */}
                  {r.thumb ? <img src={r.thumb} alt="" className="size-full object-cover" /> : r.state === "work" ? <Loader2 className="size-5 animate-spin" /> : r.state === "bad" ? <CircleAlert className="size-5 text-danger" /> : <Images className="size-5 text-muted-foreground" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.file.name}</span>
                  <span className={cn("block text-xs leading-snug text-muted-foreground", (r.state === "bad" || r.made?.fits === false) && "text-danger")}>
                    {r.made ? `${n(r.made.w)}×${n(r.made.h)} · ${less(r.file.size, r.made.blob.size)}` : r.state === "bad" ? M.bad : `${kb(r.file.size)} · ${M.wait}`}
                  </span>
                </span>
                {r.made && r.made.fits && <Check className="size-4 shrink-0 text-success" />}
                {r.made && <button type="button" className={iconBtn} aria-label={`${M.one}: ${r.file.name}`} title={M.one} onClick={() => saveFile(r.made!.blob, names()[done.indexOf(r)], r.made!.blob.type)}><Download className="size-4" /></button>}
                <button type="button" disabled={running} className={iconBtn} aria-label={`${M.remove}: ${r.file.name}`} title={M.remove} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}><X className="size-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <aside className={cn("flex flex-col gap-5 rounded-3xl bg-card p-4 shadow-soft max-lg:mt-3 lg:sticky lg:top-[calc(var(--header-h)+1rem)]", running && "pointer-events-none opacity-60")}>
        <Kind title={M.type} value={how.type} onChange={(type) => change({ type })} extra={M.same} />
        <Group title={M.side}>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={how.side === null} onClick={() => change({ side: null })} className={chip}>{M.sideFree}</button>
            {SIDES.map((s) => <button key={s} type="button" aria-pressed={how.side === s} onClick={() => change({ side: s })} className={chip}>{n(s)} px</button>)}
          </div>
        </Group>
        <Limit title={M.kb} value={how.maxKb} onChange={(maxKb) => change({ maxKb })} T={T} locale={locale} />
        <div className="pointer-events-auto max-lg:hidden">{action}</div>
      </aside>
      <div aria-hidden className="h-[calc(4.5rem+env(safe-area-inset-bottom))] lg:hidden" />
      <div data-studio-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">{action}</div>
    </div>
  );
}
