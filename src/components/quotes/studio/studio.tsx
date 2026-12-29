"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Download, Flower2, Image as ImageIcon, LayoutTemplate, Loader2, Maximize2, Redo2, Share2, Sparkles, Type, Undo2, Pencil } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { countUse } from "@/lib/feed/use";
import type { Locale } from "@/lib/i18n/config";
import { STUDIO } from "@/lib/i18n/studio";
import { OWN, SIZES, type StudioFont } from "@/lib/quotes/studio/catalog";
import { firstDesign, surprise, wear } from "@/lib/quotes/studio/rules";
import { cn } from "@/lib/utils";

import type { QuoteLabels, QuoteView } from "../quote-item";
import { quoteSignal } from "../signals";
import { addFonts, designBlob, downloadBlob, type DrawOptions, type PictureQuote } from "./draw";
import { useDesign } from "./history";
import { dropStyle, keepStyle, kept, madeWith } from "./keep";
import { BackPanel, DecoPanel, FontPanel, SizePanel, TemplatePanel, TextPanel } from "./panels";
import { a4Pdf } from "./pdf";
import { Preview } from "./preview";

const TABS = [
  ["template", LayoutTemplate],
  ["font", Type],
  ["bg", ImageIcon],
  ["text", Pencil],
  ["deco", Flower2],
  ["size", Maximize2],
] as const;
type Tab = (typeof TABS)[number][0];
type FileKind = "png" | "jpg" | "pdf";

/** Longest side kept of the reader's own photo: enough for every size, light enough for a cheap phone. */
const OWN_MAX = 1920;
async function openPhoto(f: File): Promise<ImageBitmap> {
  const all = await createImageBitmap(f);
  const k = OWN_MAX / Math.max(all.width, all.height);
  if (k >= 1) return all;
  const small = await createImageBitmap(all, { resizeWidth: Math.round(all.width * k), resizeHeight: Math.round(all.height * k), resizeQuality: "high" });
  all.close();
  return small;
}

/** Fonts switched on in the admin (Quotes → Fonts); asked once per visit, from the edge cache. */
let asked: Promise<void> | null = null;
const moreFonts = () =>
  (asked ??= fetch("/api/quotes/fonts")
    .then((r) => (r.ok ? (r.json() as Promise<{ fonts: StudioFont[] }>) : null))
    .then((j) => addFonts(j?.fonts ?? []))
    .catch(() => undefined));

/** Makes a picture of a quote. What is seen is what is saved, and all of it happens in the browser. */
export function QuoteStudio({ q, locale, labels: L, onClose }: { q: QuoteView; locale: Locale; labels: QuoteLabels; onClose: () => void }) {
  const S = STUDIO[locale];
  const topic = q.categorySlug;
  const [before] = useState(kept);
  const [styles, setStyles] = useState(before.styles);
  const { d, set, undo, redo, canUndo, canRedo } = useDesign(() => firstDesign(topic, q.no, before.used, before.size));
  const [tab, setTab] = useState<Tab>("template");
  const [own, setOwn] = useState<DrawOptions["own"]>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [kind, setKind] = useState<FileKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  const [, fontsCame] = useState(false);
  useEffect(() => {
    void moreFonts().then(() => fontsCame(true));
  }, []);

  const picture = useMemo<PictureQuote>(
    () => (mine !== null ? { text: mine.trim() || S.mineHint, author: S.mineBy, source: null, note: null } : { text: q.text, author: q.author, source: q.source, note: q.sourceState === "unsure" ? L.unsure : null }),
    [mine, q, L, S],
  );
  const kinds: FileKind[] = d.size === "a4" ? ["pdf", "png", "jpg"] : ["png", "jpg"];
  const fileKind = kind && kinds.includes(kind) ? kind : kinds[0];

  const drag = useRef(0);
  const move = (to: Parameters<typeof set>[0], end: boolean) => {
    set(to, `move${drag.current}`);
    if (end) drag.current++;
  };

  async function file(): Promise<File | null> {
    const type = fileKind === "png" ? "image/png" : "image/jpeg";
    const k = d.size === "a4" ? 1.6 : 1;
    const blob = await designBlob(picture, d, type, { own, k }).catch(() => null);
    if (!blob) return null;
    const [W, H] = SIZES[d.size];
    const out = fileKind === "pdf" ? await a4Pdf(blob, Math.round(W * k), Math.round(H * k)) : blob;
    return new File([out], `nirdeshona-quote-${d.size}.${fileKind}`, { type: out.type });
  }
  async function out(how: "save" | "share") {
    if (busy) return;
    setBusy(true);
    try {
      const f = await file();
      if (!f) return toast(S.failed);
      if (how === "share") {
        try {
          await navigator.share({ files: [f] });
        } catch (e) {
          // Closed by the reader: nothing was made. Refused by the browser: the file is saved instead.
          if ((e as Error).name === "AbortError") return;
          downloadBlob(f, f.name);
          toast(S.saved);
        }
      } else {
        downloadBlob(f, f.name);
        toast(S.saved);
      }
      madeWith(d);
      if (mine === null) quoteSignal("picture", q);
      countUse(`l:t:${d.template}`, "picture");
      countUse(`l:f:${d.font}`, "picture");
      if (d.bg !== OWN) countUse(`l:b:${d.bg}`, "picture");
    } finally {
      setBusy(false);
    }
  }
  const [canShare] = useState(() => !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] }));

  async function drop(i: number) {
    if (!(await confirm({ title: S.dropTitle, text: S.dropText, confirmLabel: S.dropYes }))) return;
    setStyles(dropStyle(i));
    toast(S.dropped);
  }
  async function takePhoto(f: File) {
    const photo = await openPhoto(f).catch(() => null);
    if (!photo) return toast(S.ownBad);
    setOwn(photo);
    set({ bg: OWN });
  }

  const p = { S, locale, q: picture, lang: q.locale, topic, d, set, own, used: before.used };
  const round = "grid size-11 place-items-center rounded-full transition hover:bg-foreground/[0.06] disabled:opacity-30";
  return (
    <>
      <Overlay
        open
        onClose={onClose}
        side="full"
        z={94}
        title={S.title}
        closeLabel={L.close}
        className="md:w-[min(72rem,calc(100%-2rem))]"
        bodyClassName="flex flex-col overflow-hidden md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]"
        footer={
          <div className="flex items-center gap-2 md:justify-end">
            <div role="radiogroup" aria-label={S.kind} className="flex h-12 shrink-0 items-center rounded-full bg-muted p-1">
              {kinds.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={fileKind === k} onClick={() => setKind(k)} className={cn("h-10 rounded-full px-3 text-xs font-semibold uppercase transition", fileKind === k ? "bg-card" : "text-muted-foreground")}>
                  {k}
                </button>
              ))}
            </div>
            {canShare && fileKind !== "pdf" && (
              <button type="button" disabled={busy} onClick={() => void out("share")} aria-label={S.share} title={S.share} className="inline-flex size-12 shrink-0 items-center justify-center gap-2 rounded-full border border-border text-[15px] font-semibold transition hover:bg-foreground/[0.04] disabled:opacity-60 md:w-auto md:px-6">
                <Share2 className="size-5" /> <span className="max-md:sr-only">{S.share}</span>
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => void out("save")} className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[15px] font-semibold text-primary-foreground transition disabled:opacity-60 md:flex-none md:px-8">
              {busy ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Download className="size-5 shrink-0" />} <span className="truncate">{S.save}</span>
            </button>
          </div>
        }
      >
        <section className="flex min-h-0 flex-1 flex-col bg-muted">
          <div className="flex shrink-0 items-center justify-between px-2 py-1">
            <span className="flex">
              <button type="button" disabled={!canUndo} onClick={undo} aria-label={S.undo} title={S.undo} className={round}>
                <Undo2 className="size-5" />
              </button>
              <button type="button" disabled={!canRedo} onClick={redo} aria-label={S.redo} title={S.redo} className={round}>
                <Redo2 className="size-5" />
              </button>
            </span>
            <button type="button" onClick={() => set(wear(d, surprise(d, topic), topic))} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold transition hover:border-foreground/40">
              <Sparkles className="size-4" /> {S.surprise}
            </button>
          </div>
          <div className="grid min-h-0 flex-1 place-items-center px-4 pb-4 md:px-8 md:pb-8">
            <Preview q={picture} d={d} own={own} label={S.move} onMove={move} />
          </div>
        </section>
        <section className="flex shrink-0 flex-col md:min-h-0 md:border-l md:border-border">
          <div role="tablist" aria-label={S.tabsLabel} className="grid shrink-0 grid-cols-6 border-y border-border md:border-t-0">
            {TABS.map(([k, Icon]) => (
              <button key={k} type="button" role="tab" id={`studio-${k}`} aria-selected={tab === k} aria-controls="studio-panel" onClick={() => setTab(k)} className={cn("flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[11.5px] font-medium transition", tab === k ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-5" />
                <span className="max-w-full truncate px-0.5">{S.tabs[k]}</span>
              </button>
            ))}
          </div>
          <div key={tab} role="tabpanel" id="studio-panel" aria-labelledby={`studio-${tab}`} className="h-[12.25rem] overflow-y-auto overscroll-contain px-4 py-3 md:h-auto md:min-h-0 md:flex-1 md:py-4">
            {tab === "template" && (
              <TemplatePanel
                {...p}
                styles={styles}
                onKeep={() => {
                  setStyles(keepStyle(d));
                  toast(S.kept);
                }}
                onDrop={(i) => void drop(i)}
              />
            )}
            {tab === "font" && <FontPanel {...p} />}
            {tab === "bg" && <BackPanel {...p} onOwn={(f) => void takePhoto(f)} />}
            {tab === "text" && (
              <TextPanel
                {...p}
                mine={mine}
                onMine={(t) => {
                  setMine(t);
                  // Choices for single words belong to the words that were there.
                  if (d.breaks.length || d.marked.length) set({ breaks: [], marked: [] });
                }}
              />
            )}
            {tab === "deco" && <DecoPanel {...p} />}
            {tab === "size" && <SizePanel {...p} />}
          </div>
        </section>
      </Overlay>
      {dialog}
    </>
  );
}
