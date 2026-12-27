"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { ChevronDown, ChevronUp, Languages, LayoutGrid, Lightbulb, ListChecks, Minus, Plus, Search, X } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { VoiceButton } from "@/components/ui/voice-button";
import { loadPdfJs } from "@/lib/browser/libs";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { linesWith, searchPages } from "@/lib/pdfchat/find";
import { PASSAGE_MAX, type PassageJob } from "@/lib/pdfchat/jobs";
import { repairBangla } from "@/lib/pdfchat/rules";
import { cn } from "@/lib/utils";

/** Which lines of which page to colour, and where to go. A new object goes there again. */
export type Target = { page: number; lines: (lines: string[]) => number[] };

const btn = "grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-40";
const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];

/** Moves only the PDF's own box: scrollIntoView would drag the whole page along. */
function bring(box: HTMLElement | null, el: HTMLElement | null | undefined, middle = false) {
  if (!box || !el) return;
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
  box.scrollTop += top - (middle ? box.clientHeight * 0.35 : 8);
}

/**
 * The PDF itself: pages drawn as they come into view, with their text on top (to select and to
 * colour), zoom, small pictures of the pages, and a search. All on this device.
 */
export function PdfViewer({ doc, texts, lang, start, target, canAsk, onPage, onPassage }: { doc: PDFDocumentProxy; texts: string[]; lang: Locale; start: number; target: Target | null; canAsk: boolean; onPage: (page: number) => void; onPassage: (job: PassageJob, text: string, page: number) => void }) {
  const T = toolText(lang).pdf;
  const n = (v: number) => formatNumber(v, lang);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [ratio, setRatio] = useState<number | null>(null);
  const [page, setPage] = useState(start);
  const [grid, setGrid] = useState(false);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [hit, setHit] = useState(0);
  const [own, setOwn] = useState<Target | null>(null);
  const [picked, setPicked] = useState<{ text: string; page: number } | null>(null);
  const [shown, setShown] = useState(target);
  // The newest wish wins: a page chip pressed after a search, or the other way round.
  if (target !== shown) {
    setShown(target);
    setOwn(null);
  }
  const mark = own ?? target;

  useEffect(() => {
    let on = true;
    void doc.getPage(1).then((p) => {
      const v = p.getViewport({ scale: 1 });
      if (on) setRatio(v.height / v.width);
    });
    return () => {
      on = false;
    };
  }, [doc]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const goTo = useCallback((p: number) => bring(box.current, box.current?.querySelector<HTMLElement>(`[data-page="${p}"]`)), []);
  // Where they stopped last time, once the pages have their size.
  const placed = useRef(false);
  useEffect(() => {
    if (placed.current || !ratio || !width) return;
    placed.current = true;
    if (start > 1) goTo(start);
  }, [ratio, width, start, goTo]);
  // Zooming keeps the page they are on.
  const zoomTo = (z: number) => {
    setZoom(z);
    window.requestAnimationFrame(() => goTo(page));
  };

  const last = useRef(start);
  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const mid = el.getBoundingClientRect().top + el.clientHeight * 0.4;
    for (const d of el.querySelectorAll<HTMLElement>("[data-page]")) {
      const r = d.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) {
        const p = Number(d.dataset.page);
        if (p !== last.current) {
          last.current = p;
          setPage(p);
          onPage(p);
        }
        return;
      }
    }
  };

  // A passage they selected.
  useEffect(() => {
    const read = () => {
      const s = document.getSelection();
      const el = box.current;
      if (!s || s.isCollapsed || !el || !s.anchorNode || !el.contains(s.anchorNode)) return setPicked(null);
      const text = repairBangla(s.toString().normalize("NFC")).replace(/[ \t]*\n[ \t]*/g, " ").trim();
      const at = (s.anchorNode.parentElement ?? el).closest<HTMLElement>("[data-page]");
      setPicked(text.length > 2 ? { text: text.slice(0, PASSAGE_MAX), page: Number(at?.dataset.page ?? 1) } : null);
    };
    let t = 0;
    const later = () => {
      window.clearTimeout(t);
      t = window.setTimeout(read, 200);
    };
    document.addEventListener("selectionchange", later);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("selectionchange", later);
    };
  }, []);

  const hits = useMemo(() => searchPages(texts, asked), [texts, asked]);
  const show = (q: string, i: number, list = hits) => {
    setHit(i);
    if (list[i]) setOwn({ page: list[i].page, lines: (l) => linesWith(l, q) });
  };
  useEffect(() => {
    const t = window.setTimeout(() => setAsked(query.trim()), 300);
    return () => window.clearTimeout(t);
  }, [query]);
  const [searched, setSearched] = useState("");
  if (asked !== searched) {
    setSearched(asked);
    setHit(0);
    setOwn(hits[0] ? { page: hits[0].page, lines: (l) => linesWith(l, asked) } : null);
  }
  const step = (d: number) => void (hits.length && show(asked, (hit + d + hits.length) % hits.length));

  const w = Math.max(0, Math.floor((width - 16) * zoom));
  const z = ZOOMS.indexOf(zoom);
  const pill = "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold hover:bg-background/15";
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-3xl bg-card shadow-soft" data-pdf-viewer>
      <div className="flex items-center gap-0.5 border-b border-border px-2 py-1">
        <button type="button" className={btn} aria-label={T.thumbs} onClick={() => setGrid(true)} data-pdf-grid>
          <LayoutGrid className="size-[18px]" />
        </button>
        <form
          className="flex items-center gap-1.5 text-sm tabular-nums"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(new FormData(e.currentTarget).get("p"));
            if (v >= 1 && v <= doc.numPages) goTo(Math.round(v));
          }}
        >
          <input key={page} name="p" defaultValue={page} inputMode="numeric" aria-label={T.goTo} className="h-9 w-12 rounded-xl bg-muted text-center outline-none focus:ring-2 focus:ring-foreground/20" data-pdf-page />
          <span className="text-muted-foreground">/ {n(doc.numPages)}</span>
        </form>
        <div className="ml-auto flex items-center">
          <button type="button" className={btn} aria-label={T.zoomOut} disabled={z <= 0} onClick={() => zoomTo(ZOOMS[z - 1])}>
            <Minus className="size-[18px]" />
          </button>
          <button type="button" className={btn} aria-label={T.zoomIn} disabled={z >= ZOOMS.length - 1} onClick={() => zoomTo(ZOOMS[z + 1])}>
            <Plus className="size-[18px]" />
          </button>
          <button type="button" className={cn(btn, finding && "bg-muted")} aria-label={T.find} aria-expanded={finding} onClick={() => (setFinding(!finding), finding && setQuery(""))} data-pdf-find>
            <Search className="size-[18px]" />
          </button>
        </div>
      </div>
      {finding && (
        <div className="flex items-center gap-1 border-b border-border px-3 py-1.5">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) step(e.shiftKey ? -1 : 1);
              if (e.key === "Escape") {
                setFinding(false);
                setQuery("");
              }
            }}
            type="search"
            placeholder={T.find}
            aria-label={T.find}
            className="h-10 min-w-0 flex-1 rounded-full bg-muted px-4 text-sm outline-none focus:ring-2 focus:ring-foreground/20"
          />
          <VoiceButton onText={setQuery} />
          <span role="status" className="shrink-0 px-1 text-xs tabular-nums text-muted-foreground" data-pdf-hits>
            {asked.length > 1 && (hits.length ? `${n(hit + 1)}/${n(hits.length)}` : T.findNone)}
          </span>
          <button type="button" className={btn} aria-label={T.prev} disabled={!hits.length} onClick={() => step(-1)}>
            <ChevronUp className="size-[18px]" />
          </button>
          <button type="button" className={btn} aria-label={T.next} disabled={!hits.length} onClick={() => step(1)}>
            <ChevronDown className="size-[18px]" />
          </button>
        </div>
      )}
      <div ref={box} onScroll={onScroll} tabIndex={0} aria-label={T.pdfTab} className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted/60 p-2 outline-none">
        {ratio && w > 0 && Array.from({ length: doc.numPages }, (_, i) => <PageView key={i} doc={doc} n={i + 1} label={T.page.replace("{n}", n(i + 1))} width={w} ratio={ratio} root={box} mark={mark} />)}
      </div>
      {picked && canAsk && (
        // Not at the words themselves: a phone puts its own copy menu there.
        <div className="absolute inset-x-2 bottom-2 z-10 flex justify-center">
          <div className="flex max-w-full items-center overflow-x-auto rounded-full bg-foreground p-1 text-background shadow-float" data-pdf-passage onPointerDown={(e) => e.preventDefault()}>
            {(
              [
                ["explain", Lightbulb, T.explain],
                ["translate", Languages, T.translate],
                ["ask", ListChecks, T.makeQuestions],
              ] as const
            ).map(([job, Icon, label]) => (
              <button key={job} type="button" className={pill} onClick={() => (onPassage(job, picked.text, picked.page), document.getSelection()?.removeAllRanges())}>
                <Icon className="size-4" /> {label}
              </button>
            ))}
            <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-background/15" aria-label={toolText(lang).cancel} onClick={() => document.getSelection()?.removeAllRanges()}>
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      {grid && (
        <Overlay open onClose={() => setGrid(false)} side="bottom" title={T.thumbs} closeLabel={toolText(lang).close} className="sm:max-w-3xl" z={80}>
          <Thumbs doc={doc} now={page} n={n} ratio={ratio ?? 1.4} label={(p) => T.page.replace("{n}", n(p))} onPick={(p) => (setGrid(false), window.setTimeout(() => goTo(p), 50))} />
        </Overlay>
      )}
    </div>
  );
}

/** Pieces of text on one baseline, as one line. */
function linesOf(layer: HTMLElement): { text: string; spans: HTMLElement[] }[] {
  const lines: { text: string; spans: HTMLElement[]; mid: number; h: number; right: number }[] = [];
  for (const s of layer.querySelectorAll<HTMLElement>("span:not(.markedContent)")) {
    const text = s.textContent ?? "";
    const l = lines.at(-1);
    if (!text.trim()) {
      if (l && text) l.text += " ";
      continue;
    }
    const r = s.getBoundingClientRect();
    const mid = r.top + r.height / 2;
    if (l && Math.abs(l.mid - mid) < l.h * 0.5) {
      // A Bangla word often comes in several pieces: only a real gap is a space.
      l.text += (r.left - l.right > l.h * 0.15 ? " " : "") + text;
      l.spans.push(s);
      l.right = r.right;
    } else lines.push({ text, spans: [s], mid, h: r.height, right: r.right });
  }
  return lines;
}

function PageView({ doc, n, label, width, ratio, root, mark }: { doc: PDFDocumentProxy; n: number; label: string; width: number; ratio: number; root: React.RefObject<HTMLDivElement | null>; mark: Target | null }) {
  const el = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [own, setOwn] = useState(ratio);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    if (!el.current) return;
    const o = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: root.current, rootMargin: "80% 0px" });
    o.observe(el.current);
    return () => o.disconnect();
  }, [root]);

  useEffect(() => {
    const c = canvas.current;
    const t = layer.current;
    if (!near || !c || !t) return;
    let on = true;
    let task: { cancel: () => void; promise: Promise<unknown> } | null = null;
    void (async () => {
      const page = await doc.getPage(n);
      const one = page.getViewport({ scale: 1 });
      if (!on) return;
      setOwn(one.height / one.width);
      const viewport = page.getViewport({ scale: width / one.width });
      // Sharp on a phone's screen, without a canvas too big for its memory.
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(9_000_000 / (viewport.width * viewport.height)));
      c.width = Math.round(viewport.width * dpr);
      c.height = Math.round(viewport.height * dpr);
      const job = page.render({ canvas: c, viewport, transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0] });
      task = job;
      await job.promise;
      const { TextLayer } = await loadPdfJs();
      if (!on) return;
      t.replaceChildren();
      t.style.setProperty("--total-scale-factor", String(viewport.scale));
      await new TextLayer({ textContentSource: page.streamTextContent(), container: t, viewport }).render();
      if (on) setReady((x) => x + 1);
    })().catch(() => {
      /* cancelled, or a page that can't be drawn stays blank */
    });
    return () => {
      on = false;
      task?.cancel();
      // Pages far away give their memory back.
      c.width = c.height = 0;
      t.replaceChildren();
    };
  }, [near, doc, n, width]);

  // Go to the page asked for, then to the coloured lines once its text is there.
  useEffect(() => {
    if (mark?.page === n) bring(root.current, el.current);
  }, [mark, n, root]);
  useEffect(() => {
    const t = layer.current;
    if (!ready || !t) return;
    for (const s of t.querySelectorAll(".pdf-mark")) s.classList.remove("pdf-mark");
    if (mark?.page !== n) return;
    const lines = linesOf(t);
    const hit = mark.lines(lines.map((l) => l.text)).map((i) => lines[i]);
    for (const l of hit) for (const s of l.spans) s.classList.add("pdf-mark");
    bring(root.current, hit[0]?.spans[0], true);
  }, [ready, mark, n, root]);

  return (
    <div ref={el} data-page={n} role="group" aria-label={label} className="relative mx-auto mb-2 bg-white shadow-soft" style={{ width, height: Math.round(width * own) }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div ref={layer} className="pdf-text" />
    </div>
  );
}

function Thumbs({ doc, now, n, ratio, label, onPick }: { doc: PDFDocumentProxy; now: number; n: (v: number) => string; ratio: number; label: (p: number) => string; onPick: (p: number) => void }) {
  return (
    <ul className="grid grid-cols-3 gap-3 p-4 sm:grid-cols-5" data-pdf-thumbs>
      {Array.from({ length: doc.numPages }, (_, i) => (
        <li key={i}>
          <button type="button" onClick={() => onPick(i + 1)} aria-label={label(i + 1)} aria-current={now === i + 1 || undefined} className={cn("w-full rounded-xl p-1.5 text-center text-xs tabular-nums hover:bg-muted", now === i + 1 && "bg-muted font-bold ring-2 ring-foreground")}>
            <Thumb doc={doc} n={i + 1} ratio={ratio} now={now === i + 1} />
            <span className="mt-1 block">{n(i + 1)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Thumb({ doc, n, ratio, now }: { doc: PDFDocumentProxy; n: number; ratio: number; now: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    if (now) c.scrollIntoView({ block: "center" });
    let done = false;
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || done) return;
        done = true;
        void doc
          .getPage(n)
          .then((page) => {
            const viewport = page.getViewport({ scale: 220 / page.getViewport({ scale: 1 }).width });
            c.width = Math.round(viewport.width);
            c.height = Math.round(viewport.height);
            return page.render({ canvas: c, viewport }).promise;
          })
          .catch(() => {});
      },
      { rootMargin: "200px" },
    );
    o.observe(c);
    return () => o.disconnect();
  }, [doc, n, now]);
  return <canvas ref={ref} aria-hidden className="w-full rounded-md bg-white shadow-soft" style={{ aspectRatio: 1 / ratio }} />;
}
