"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

import { CreditLine } from "@/components/credits/credit-line";
import { Camera, Check, FileText, Images, LoaderCircle, Maximize, PenLine, Plus, RotateCw, Sparkles, Trash2, TriangleAlert } from "@/components/icons";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { pageJpeg, preparePage, readOnDevice } from "@/lib/browser/ocr";
import { figureOn, openPdf, pagePicture, textOf } from "@/lib/browser/pdf-text";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { photoText } from "@/lib/i18n/photo";
import { codeInside, tidySpaces } from "@/lib/pdfchat/code";
import { holed, pageReadable } from "@/lib/pdfchat/find";
import { mathInside } from "@/lib/pdfchat/layout";
import { FILE_MAX, readability, repairBangla } from "@/lib/pdfchat/rules";
import { SURE } from "@/lib/photo/rules";
import { cn } from "@/lib/utils";

import { CropBox, WHOLE, type Box } from "./crop-box";

const PAGES = 10;
/** Pages of a PDF taken at once: its own text costs nothing to read, only the scanned ones count as photos. */
const PDF_PAGES = 60;
/** Sharpness below which a page is likely too blurry to read (lib/browser/clean-photo). */
const SOFT = 12;

type Page = { id: number; canvas: HTMLCanvasElement; url: string; box: Box; soft: boolean; /** A PDF page that has its own text: nothing to recognise. */ known?: string; /** …but it has formulas or a figure, which AI reads better. */ maths?: boolean };
/** A PDF page's own text; null: only its picture can be read. */
type Own = { p: number; text: string | null; maths: boolean };
type Pdf = { doc: PDFDocumentProxy; name: string; from: number; to: number };
type Credits = { signedIn: boolean; left?: number; renewsAt?: string | null; cost?: number };
type Step = { name: "pages" } | { name: "pdf"; p: number; t: number } | { name: "reading"; ai: boolean; p: number; t: number; loading: boolean } | { name: "check"; weak: boolean; /** Formulas in what the device read. */ maths?: boolean; byAi: boolean };

let ids = 0;

async function toCanvas(file: File): Promise<HTMLCanvasElement | null> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return c;
  } catch {
    return null;
  }
}

const asPage = (canvas: HTMLCanvasElement): Page => ({ id: ++ids, canvas, url: canvas.toDataURL("image/jpeg", 0.8), box: WHOLE, soft: preparePage(canvas).sharp < SOFT });

function turned(c: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = c.height;
  out.height = c.width;
  const g = out.getContext("2d")!;
  g.translate(out.width, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(c, 0, 0);
  return out;
}

function cut({ canvas, box }: Page): HTMLCanvasElement {
  if (box === WHOLE) return canvas;
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(canvas.width * (box.r - box.l)));
  out.height = Math.max(1, Math.round(canvas.height * (box.b - box.t)));
  out.getContext("2d")!.drawImage(canvas, -Math.round(canvas.width * box.l), -Math.round(canvas.height * box.t));
  return out;
}

/** The text a PDF page holds itself; null: it is a picture, in an old font that comes out garbled, or its conjuncts are lost. */
async function ownText(doc: PDFDocumentProxy, p: number): Promise<Own> {
  const [got] = await textOf(doc, p, p);
  if (holed(got?.text ?? "")) return { p, text: null, maths: false };
  const text = tidySpaces(repairBangla(got?.text ?? "")).replace(/^\n+/, "").trimEnd();
  return { p, text: pageReadable(text) && readability(text) === "ok" ? text : null, maths: !!got?.hard || (await figureOn(doc, p)) };
}

/** `max`: how much text there is room for, so a long PDF isn't read further than needed. `start`: a PDF already chosen. */
export function PhotoDialog({ lang, ai, hand: startHand, max = Infinity, start, onClose, onText }: { lang: Locale; ai: boolean; hand: boolean; max?: number; start?: File; onClose: () => void; onText: (text: string, title?: string) => void }) {
  const T = photoText(lang);
  const n = (v: number) => formatNumber(v, lang);
  const [pages, setPages] = useState<Page[]>([]);
  const [at, setAt] = useState(0);
  const [hand, setHand] = useState(startHand);
  const [step, setStep] = useState<Step>({ name: "pages" });
  const [text, setText] = useState("");
  const [unclear, setUnclear] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  /** The pages of a PDF that all had their own text. */
  const [own, setOwn] = useState<Own[]>([]);
  const run = useRef(0);
  const open = useRef<PDFDocumentProxy | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  // The price is asked for only once AI is a likely choice.
  const wantAi = ai && (hand || (step.name === "check" && (step.weak || step.maths) && !step.byAi));
  useEffect(() => {
    if (!wantAi || credits) return;
    let on = true;
    void fetch("/api/study/photo")
      .then((r) => r.json())
      .then((c: Credits) => on && setCredits(c))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [wantAi, credits]);
  useEffect(
    () => () => {
      run.current++;
      abort.current?.abort();
      void open.current?.loadingTask.destroy();
      open.current = null;
    },
    [],
  );
  const given = useRef(start);
  useEffect(() => {
    // Once, also when the effect runs twice in development.
    const f = given.current;
    given.current = undefined;
    if (f) queueMicrotask(() => void choosePdf(f));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function choosePdf(file: File) {
    setError(null);
    if (file.size > FILE_MAX) return setError(T.pdfBig);
    try {
      const doc = await openPdf(file);
      await open.current?.loadingTask.destroy();
      open.current = doc;
      setPages([]);
      setPdf({ doc, name: file.name.replace(/\.pdf$/i, ""), from: 1, to: Math.min(5, doc.numPages) });
    } catch {
      setError(T.pdfBad);
    }
  }
  /** Pages with their own text need no reading; scanned ones join the photos. */
  async function takePdf() {
    if (!pdf) return;
    const me = ++run.current;
    const to = Math.min(Math.max(pdf.from, pdf.to), pdf.from + PDF_PAGES - 1);
    const got: Own[] = [];
    setError(null);
    setOwn([]);
    try {
      let size = 0;
      for (let p = pdf.from; p <= to && size < max; p++) {
        setStep({ name: "pdf", p: p - pdf.from + 1, t: to - pdf.from + 1 });
        const one = await ownText(pdf.doc, p);
        if (run.current !== me) return;
        got.push(one);
        size += one.text?.length ?? 0;
      }
      if (got.every((x) => x.text !== null)) {
        setText(got.map((x) => x.text).join("\n\n").slice(0, max));
        setUnclear([]);
        setOwn(got);
        return setStep({ name: "check", weak: false, maths: got.some((x) => x.maths), byAi: false });
      }
      const list = got.slice(0, PAGES);
      const made: Page[] = [];
      for (const [i, x] of list.entries()) {
        setStep({ name: "pdf", p: i + 1, t: list.length });
        const canvas = await pagePicture(pdf.doc, x.p, x.text === null || x.maths ? 2000 : 500);
        if (run.current !== me) return;
        made.push({ ...asPage(canvas), ...(x.text === null ? {} : { known: x.text, maths: x.maths, soft: false }) });
      }
      if (got.length > PAGES) setError(T.max.replace("{n}", n(PAGES)));
      setPages(made);
      setAt(Math.max(0, made.findIndex((x) => x.known === undefined)));
      if (!hand) return void read(false, made);
      setStep({ name: "pages" });
    } catch (e) {
      console.warn("[pdf]", e);
      if (run.current !== me) return;
      setError(T.pdfBad);
      setStep({ name: "pages" });
    }
  }

  async function take(list: FileList | null) {
    const files = [...(list ?? [])];
    setError(null);
    if (!files.length) return;
    const doc = files.find((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    if (doc) return choosePdf(doc);
    const room = PAGES - pages.length;
    if (files.length > room) setError(T.max.replace("{n}", n(PAGES)));
    const got: Page[] = [];
    for (const f of files.slice(0, room)) {
      const c = await toCanvas(f);
      if (c) got.push(asPage(c));
      else setError(T.notImage);
    }
    if (got.length) {
      setAt(pages.length);
      setPages((p) => [...p, ...got]);
    }
    for (const r of [camera, gallery]) if (r.current) r.current.value = "";
  }

  const stop = () => {
    run.current++;
    abort.current?.abort();
    setStep({ name: "pages" });
  };

  /** One page read by AI; null when this reading was stopped, a string when it failed (the reason). */
  async function aiPage(part: HTMLCanvasElement, live: () => boolean): Promise<{ text: string; unclear: string[] } | string | null> {
    abort.current = new AbortController();
    const r = await fetch("/api/study/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: pageJpeg(part), hand }), signal: abort.current.signal })
      .then(async (res) => ({ status: res.status, body: (await res.json().catch(() => ({}))) as { ok?: boolean; text?: string; unclear?: string[]; remaining?: number | null; error?: string } }))
      .catch(() => null);
    if (!live()) return null;
    if (!r?.body.ok) {
      const code = (r?.body.error ?? (r?.status === 429 ? "busy" : "unavailable")) as keyof typeof T.errors;
      if (code === "quota") setCredits((c) => (c ? { ...c, left: Math.min(c.left ?? 0, (c.cost ?? 1) - 1) } : c));
      return T.errors[code] ?? T.errors.unavailable;
    }
    if (typeof r.body.remaining === "number") setCredits((c) => (c ? { ...c, left: r.body.remaining! } : c));
    return { text: r.body.text!, unclear: r.body.unclear ?? [] };
  }

  /** The PDF pages with formulas read by AI from their picture; the other pages keep their own text. */
  async function readMaths() {
    if (!pdf) return;
    const me = ++run.current;
    const live = () => run.current === me;
    const list = own.filter((x) => x.maths).slice(0, PAGES);
    const got = new Map<number, string>();
    const doubt: string[] = [];
    setError(null);
    for (const [i, x] of list.entries()) {
      setStep({ name: "reading", ai: true, p: i + 1, t: list.length, loading: false });
      const canvas = await pagePicture(pdf.doc, x.p, 2000).catch(() => null);
      if (!live()) return;
      const r = canvas ? await aiPage(canvas, live) : T.errors.photo;
      if (r === null) return;
      if (typeof r === "string") {
        setError(r);
        break;
      }
      got.set(x.p, r.text);
      doubt.push(...r.unclear);
    }
    const now = own.map((x) => ({ ...x, text: got.get(x.p) ?? x.text, maths: x.maths && !got.has(x.p) }));
    setOwn(now);
    setText(now.map((x) => x.text).join("\n\n").slice(0, max));
    setUnclear([...new Set(doubt)].slice(0, 16));
    setStep({ name: "check", weak: false, maths: now.some((x) => x.maths), byAi: false });
  }

  async function read(byAi: boolean, pages: Page[]) {
    const me = ++run.current;
    const live = () => run.current === me;
    setError(null);
    setOwn([]);
    const texts: string[] = [];
    const doubt: string[] = [];
    let sure = 100;
    for (let i = 0; i < pages.length; i++) {
      const known = byAi && pages[i].maths ? undefined : pages[i].known;
      if (known !== undefined) {
        texts.push(known);
        continue;
      }
      setStep({ name: "reading", ai: byAi, p: i + 1, t: pages.length, loading: false });
      const part = cut(pages[i]);
      if (byAi) {
        const r = await aiPage(part, live);
        if (r === null) return;
        if (typeof r === "string") {
          setError(r);
          // Pages already read (and paid for) are never thrown away.
          if (!texts.length) return setStep({ name: "pages" });
          break;
        }
        texts.push(r.text);
        doubt.push(...r.unclear);
      } else {
        try {
          const r = await readOnDevice(part, (s) => live() && setStep({ name: "reading", ai: false, p: i + 1, t: pages.length, loading: s.step === "load" }));
          if (!live()) return;
          texts.push(r.text);
          doubt.push(...r.doubtful);
          sure = Math.min(sure, r.sure);
        } catch (e) {
          console.warn("[ocr]", e);
          if (!live()) return;
          setError(T.errors.device);
          setStep({ name: "check", weak: true, byAi: false });
          setText("");
          return;
        }
      }
    }
    setText(texts.filter(Boolean).join("\n\n").slice(0, max));
    setUnclear([...new Set(doubt)].slice(0, 16));
    setStep({ name: "check", weak: !byAi && sure < SURE, maths: !byAi && (pages.some((p) => p.maths) || texts.some((t) => mathInside(t) || codeInside(t))), byAi });
  }

  const page = pages[Math.min(at, pages.length - 1)];
  const change = (p: Partial<Page>) => setPages((all) => all.map((x) => (x.id === page?.id ? { ...x, ...p } : x)));
  const toAi = own.length ? Math.min(PAGES, own.filter((x) => x.maths).length) : pages.filter((p) => p.known === undefined || p.maths).length;
  const total = (credits?.cost ?? 0) * toAi;
  const short = !!credits?.signedIn && (credits.left ?? 0) < total;
  const soft = "inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70";
  const main = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";

  const aiBox = (
    <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-4" data-photo-ai>
      {credits && !credits.signedIn ? (
        <p className="text-sm">
          {T.login}{" "}
          <Link href={`/${lang}/login`} className="font-semibold underline underline-offset-2">
            {T.errors.login}
          </Link>
        </p>
      ) : (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">{T.aiNote}</p>
          {credits?.signedIn && <CreditLine cost={total} left={credits.left ?? 0} renewsAt={credits.renewsAt ?? null} lang={lang} />}
        </>
      )}
    </div>
  );

  let footer = null;
  if (step.name === "pages" && page)
    footer = (
      <button type="button" className={cn(main, "w-full")} disabled={hand && (!credits?.signedIn || short)} onClick={() => void read(hand, pages)} data-photo-read>
        {hand ? <Sparkles className="size-4" /> : <Check className="size-4" />} {hand ? T.ai : T.read}
      </button>
    );
  else if (step.name === "pages" && pdf)
    footer = (
      <button type="button" className={cn(main, "w-full")} onClick={() => void takePdf()} data-pdf-take>
        <Check className="size-4" /> {T.read}
      </button>
    );
  else if (step.name === "reading" || step.name === "pdf")
    footer = (
      <button type="button" className={cn(soft, "h-12 w-full justify-center")} onClick={stop}>
        {T.stop}
      </button>
    );
  else if (step.name === "check")
    footer = (
      <div className="flex gap-2">
        <button type="button" className={cn(soft, "h-12")} onClick={() => setStep({ name: "pages" })}>
          {T.again}
        </button>
        <button type="button" className={main} disabled={!text.trim()} onClick={() => onText(text.trim(), pdf?.name)} data-photo-use>
          {T.use}
        </button>
      </div>
    );

  return (
    <Overlay open onClose={onClose} side="full" title={T.title} closeLabel={T.close} z={90} footer={footer} bodyClassName="p-4 sm:p-5">
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void take(e.target.files)} />
      <input ref={gallery} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void take(e.target.files)} data-photo-files />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <input
        ref={files}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        data-photo-pdf
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void choosePdf(f);
          e.target.value = "";
        }}
      />

      {step.name === "pages" && !page && pdf && (
        <div className="mx-auto flex max-w-md flex-col gap-5 pt-4 sm:pt-10">
          <p className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3 text-sm font-semibold">
            <FileText className="size-5 shrink-0" /> <span className="min-w-0 break-words">{pdf.name}</span>
          </p>
          <fieldset className="flex flex-col gap-2 text-sm">
            <legend className="mb-1.5">{T.pdfPages.replace("{n}", n(pdf.doc.numPages))}</legend>
            <div className="flex items-center gap-3">
              {(["from", "to"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={pdf.doc.numPages}
                  value={pdf[k]}
                  aria-label={k === "from" ? T.pdfFrom : T.pdfTo}
                  onChange={(e) => setPdf({ ...pdf, [k]: Math.max(1, Math.min(pdf.doc.numPages, Math.round(Number(e.target.value)) || 1)) })}
                  className="h-12 w-full rounded-2xl border border-border bg-card px-4 text-center text-base outline-none focus:border-foreground"
                />
              ))}
            </div>
          </fieldset>
          <p className="text-xs leading-relaxed text-muted-foreground">{T.pdfNote}</p>
          <button type="button" className={cn(soft, "self-start")} onClick={() => setPdf(null)}>
            {T.other}
          </button>
        </div>
      )}

      {step.name === "pages" && !page && !pdf && (
        <div className="mx-auto flex max-w-md flex-col gap-5 pt-4 text-center sm:pt-10">
          <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-muted">
            <Camera className="size-7" />
          </span>
          <p className="text-[0.95rem] leading-relaxed">{T.intro}</p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { ref: camera, Icon: Camera, label: T.camera, dark: true },
              { ref: gallery, Icon: Images, label: T.gallery, dark: false },
              { ref: files, Icon: FileText, label: T.pdf, dark: false },
            ].map(({ ref, Icon, label, dark }) => (
              <button key={label} type="button" onClick={() => ref.current?.click()} className={cn("flex h-24 flex-col items-center justify-center gap-2 rounded-3xl px-1 text-sm font-semibold", dark ? "bg-foreground text-background" : "bg-muted hover:bg-border/70")}>
                <Icon className="size-6" /> {label}
              </button>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{T.tips}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">{T.freeNote}</p>
        </div>
      )}

      {step.name === "pages" && page && (
        <div className="flex flex-col gap-4">
          {ai && (
            <div role="group" aria-label={T.kind} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
              {[false, true].map((h) => (
                <button key={String(h)} type="button" aria-pressed={hand === h} onClick={() => setHand(h)} className={cn("h-10 rounded-xl text-sm font-semibold", hand === h ? "bg-card shadow-soft" : "text-muted-foreground")}>
                  {h ? T.hand : T.printed}
                </button>
              ))}
            </div>
          )}
          {page.soft && (
            <p className="flex items-start gap-2 rounded-2xl bg-warning-soft px-4 py-3 text-sm" role="status">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {T.blurry}
            </p>
          )}
          <CropBox url={page.url} ratio={page.canvas.width / page.canvas.height} box={page.box} onChange={(box) => change({ box })} label={T.corner} n={n} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={soft} onClick={() => change({ ...asPage(turned(page.canvas)), id: page.id })}>
              <RotateCw className="size-4" /> {T.rotate}
            </button>
            {page.box !== WHOLE && (
              <button type="button" className={soft} onClick={() => change({ box: WHOLE })}>
                <Maximize className="size-4" /> {T.whole}
              </button>
            )}
            <button type="button" className={soft} onClick={() => (setPages((p) => p.filter((x) => x.id !== page.id)), setAt(0))}>
              <Trash2 className="size-4" /> {T.remove}
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {pages.map((p, i) => (
              <button key={p.id} type="button" onClick={() => setAt(i)} aria-label={T.page.replace("{n}", n(i + 1))} aria-pressed={p.id === page.id} className={cn("relative size-16 shrink-0 overflow-hidden rounded-xl border-2", p.id === page.id ? "border-foreground" : "border-transparent")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a photo in the browser's memory */}
                <img src={p.url} alt="" className="size-full object-cover" />
                <span className="absolute bottom-0.5 right-0.5 rounded-md bg-black/70 px-1.5 text-[0.7rem] font-semibold text-white">{n(i + 1)}</span>
              </button>
            ))}
            {pages.length < PAGES && (
              <button type="button" onClick={() => gallery.current?.click()} className="grid h-16 shrink-0 place-items-center rounded-xl bg-muted px-4 text-xs font-semibold hover:bg-border/70">
                <span className="flex items-center gap-1.5">
                  <Plus className="size-4" /> {T.add}
                </span>
              </button>
            )}
          </div>
          {hand ? aiBox : <p className="text-xs leading-relaxed text-muted-foreground">{T.cropHint}</p>}
        </div>
      )}

      {(step.name === "reading" || step.name === "pdf") && (
        <div className="grid min-h-64 place-items-center text-center" role="status">
          <div className="flex flex-col items-center gap-4">
            <LoaderCircle className="size-8 animate-spin text-muted-foreground" />
            <p className="max-w-xs text-sm font-semibold">{step.name === "pdf" ? T.reading.replace("{p}", n(step.p)).replace("{t}", n(step.t)) : step.loading ? T.loading : (step.ai ? T.readingAi : T.reading).replace("{p}", n(step.p)).replace("{t}", n(step.t))}</p>
          </div>
        </div>
      )}

      {step.name === "check" && (
        <div className="flex h-full flex-col gap-4">
          {text ? (
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                <PenLine className="size-4" /> {T.check}
              </h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{T.checkHint}</p>
            </div>
          ) : (
            !error && <p className="text-sm">{T.none}</p>
          )}
          {unclear.length > 0 && (
            <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm leading-relaxed">
              {T.unclear} <span className="font-semibold">{unclear.join(", ")}</span>
            </p>
          )}
          {ai && (step.weak || step.maths) && (
            <div className="flex flex-col gap-3">
              <p className="text-sm">{step.weak ? T.weak : T.maths}</p>
              {aiBox}
              {credits?.signedIn && !short && (
                <button type="button" className={cn(soft, "self-start")} onClick={() => void (own.length ? readMaths() : read(true, pages))} data-photo-maths>
                  <Sparkles className="size-4" /> {T.ai}
                </button>
              )}
            </div>
          )}
          {(text || !error) && (
            <textarea value={text} onChange={(e) => setText(e.target.value)} aria-label={T.check} className="min-h-72 w-full flex-1 resize-y rounded-2xl border border-border bg-background px-4 py-3 text-[0.95rem] leading-relaxed outline-none focus:border-foreground" data-photo-result />
          )}
        </div>
      )}
    </Overlay>
  );
}
