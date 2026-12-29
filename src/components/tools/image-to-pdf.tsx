"use client";

import { ArrowDown, ArrowUp, FileDown, ImagePlus, Loader2, X } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { takeFiles } from "@/lib/browser/draft";
import { loadJsPdf } from "@/lib/browser/libs";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { field, Label, panel, Segmented } from "./ui";

type Item = { id: number; file: File; url: string };
type Page = "a4" | "letter" | "fit";
type Orient = "auto" | "portrait" | "landscape";
type Margin = "none" | "small" | "large";
type Quality = "high" | "medium" | "low";

const SIZES = { a4: [210, 297], letter: [215.9, 279.4] } as const;
const MARGIN = { none: 0, small: 8, large: 18 } as const;
const QUALITY = { high: { px: 2400, q: 0.9 }, medium: { px: 1800, q: 0.78 }, low: { px: 1200, q: 0.6 } } as const;

const kb = (n: number, locale: Locale) => (n > 1024 * 1024 ? `${formatNumber((n / 1024 / 1024).toFixed(1), locale)} MB` : `${formatNumber(Math.round(n / 1024), locale)} KB`);

/** Several images → one PDF, in the browser (jsPDF loads only when making the file). */
export function ImageToPdf({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const P = t.imgpdf;
  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState<Page>("a4");
  const [orient, setOrient] = useState<Orient>("auto");
  const [margin, setMargin] = useState<Margin>("small");
  const [quality, setQuality] = useState<Quality>("medium");
  const [name, setName] = useState("documents");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(1);

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (files: Iterable<File> | null) => {
    if (!files) return;
    const next = [...files].filter((f) => f.type.startsWith("image/")).map((file) => ({ id: seq.current++, file, url: URL.createObjectURL(file) }));
    setItems((x) => [...x, ...next].slice(0, 60));
    setDone(null);
  };
  // Photos chosen on the tools' home come along.
  const addRef = useRef(add);
  useEffect(() => {
    const got = takeFiles("image/");
    if (got.length) addRef.current(got);
  }, []);
  const move = (i: number, d: -1 | 1) =>
    setItems((x) => {
      const y = [...x];
      [y[i], y[i + d]] = [y[i + d], y[i]];
      return y;
    });

  async function make() {
    if (!items.length) return;
    setBusy(true);
    setDone(null);
    try {
      const { jsPDF } = await loadJsPdf();
      let doc: InstanceType<typeof jsPDF> | null = null;
      const Q = QUALITY[quality];
      for (const it of items) {
        const bmp = await createImageBitmap(it.file);
        const scale = Math.min(1, Q.px / Math.max(bmp.width, bmp.height));
        const w = Math.round(bmp.width * scale);
        const h = Math.round(bmp.height * scale);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(bmp, 0, 0, w, h);
        bmp.close();
        const data = c.toDataURL("image/jpeg", Q.q);
        const wide = w > h;
        let pw: number, ph: number;
        if (page === "fit") {
          pw = (w * 25.4) / 150;
          ph = (h * 25.4) / 150;
        } else {
          const [a, b] = SIZES[page];
          const land = orient === "landscape" || (orient === "auto" && wide);
          [pw, ph] = land ? [b, a] : [a, b];
        }
        const m = page === "fit" ? 0 : MARGIN[margin];
        const o = pw > ph ? "landscape" : "portrait";
        if (!doc) doc = new jsPDF({ unit: "mm", format: [pw, ph], orientation: o, compress: true });
        else doc.addPage([pw, ph], o);
        const r = Math.min((pw - 2 * m) / w, (ph - 2 * m) / h);
        const dw = w * r;
        const dh = h * r;
        doc.addImage(data, "JPEG", (pw - dw) / 2, (ph - dh) / 2, dw, dh, undefined, "FAST");
      }
      const blob = doc!.output("blob");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(name.trim() || "documents").replace(/[\\/:*?"<>|]+/g, "-")}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setDone(P.done.replace("{size}", kb(blob.size, locale)));
    } catch {
      setDone(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section
        className={cn(panel, "min-h-72", drag && "ring-2 ring-foreground")}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
      >
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
        {!items.length ? (
          <button type="button" onClick={() => input.current?.click()} className="grid h-full min-h-64 w-full place-items-center rounded-2xl border-2 border-dashed border-border text-center transition hover:bg-muted/50">
            <span className="flex flex-col items-center gap-2 p-6">
              <ImagePlus className="size-10 text-muted-foreground" />
              <span className="text-lg font-bold">{P.pick}</span>
              <span className="text-sm text-muted-foreground">{P.pickHint}</span>
            </span>
          </button>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-semibold">{P.count.replace("{n}", formatNumber(items.length, locale))}</p>
              <button type="button" onClick={() => input.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold hover:bg-muted">
                <ImagePlus className="size-4" /> {P.add}
              </button>
            </div>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {items.map((it, i) => (
                <li key={it.id} className="group relative overflow-hidden rounded-2xl bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt={it.file.name} className="aspect-[3/4] w-full object-cover" />
                  <span className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{formatNumber(i + 1, locale)}</span>
                  <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={P.up} className="grid size-8 place-items-center rounded-full bg-white/90 text-black disabled:opacity-30">
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={P.down} className="grid size-8 place-items-center rounded-full bg-white/90 text-black disabled:opacity-30">
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(it.url);
                        setItems((x) => x.filter((y) => y.id !== it.id));
                      }}
                      aria-label={P.remove}
                      className="grid size-8 place-items-center rounded-full bg-white/90 text-black"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      <section className={cn(panel, "flex h-fit flex-col gap-4 lg:sticky lg:top-20")}>
        <div>
          <Label>{P.page}</Label>
          <Segmented label={P.page} value={page} onChange={setPage} options={[{ id: "a4", label: P.a4 }, { id: "letter", label: P.letter }, { id: "fit", label: P.fit }]} />
        </div>
        {page !== "fit" && (
          <>
            <div>
              <Label>{P.orientation}</Label>
              <Segmented label={P.orientation} value={orient} onChange={setOrient} options={[{ id: "auto", label: P.auto }, { id: "portrait", label: P.portrait }, { id: "landscape", label: P.landscape }]} />
            </div>
            <div>
              <Label>{P.margin}</Label>
              <Segmented label={P.margin} value={margin} onChange={setMargin} options={[{ id: "none", label: P.none }, { id: "small", label: P.small }, { id: "large", label: P.large }]} />
            </div>
          </>
        )}
        <div>
          <Label>{P.quality}</Label>
          <Segmented label={P.quality} value={quality} onChange={setQuality} options={[{ id: "high", label: P.qHigh }, { id: "medium", label: P.qMed }, { id: "low", label: P.qLow }]} />
        </div>
        <div>
          <Label htmlFor="pdf-name">{P.fileName}</Label>
          <input id="pdf-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 80))} className={field} />
        </div>
        <button type="button" disabled={!items.length || busy} onClick={() => void make()} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-40">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <FileDown className="size-5" />} {busy ? P.working : P.make}
        </button>
        {done && <p className="rounded-2xl bg-success-soft px-4 py-2.5 text-sm font-semibold text-success">{done}</p>}
        <p className="text-xs text-muted-foreground">{P.tip}</p>
      </section>
    </div>
  );
}
