"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";

import { Check, Loader2 } from "@/components/icons";
import { thumb } from "@/lib/browser/pdf-desk";
import type { Locale } from "@/lib/i18n/config";
import type { PdfText } from "@/lib/i18n/pdf-studio";
import { numberText, onPaper, paperFor, type Desk, type Item, type Page, type Source } from "@/lib/tools/pdf/model";
import { cn } from "@/lib/utils";

import { fill } from "../base/parts";

/** The sheet as the reader sees it, and where the page's own picture lies on it before turning. */
export function shape(p: Page, desk: Desk, image: boolean) {
  const side = p.turn % 180 !== 0;
  if (!image) return { w: side ? p.h : p.w, h: side ? p.w : p.h, at: null };
  const s = paperFor(desk.paper, side ? p.h : p.w, side ? p.w : p.h);
  return { w: s.w, h: s.h, at: onPaper(side ? p.h : p.w, side ? p.w : p.h, s.w, s.h, desk.paper === "fit" ? 0 : (desk.margin * 72) / 25.4) };
}

function Picture({ page, desk, image, place }: { page: Page; desk: Desk; image: boolean; place: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (!page.src || !box.current) return;
    let seen = false;
    let gone = false;
    const see = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        // A page only flown past while scrolling is not drawn.
        if (seen)
          window.setTimeout(() => {
            if (seen && !gone) thumb(page.src, page.n, () => seen && !gone).then((u) => !gone && (setUrl(u), see.disconnect()), (e2: Error) => !gone && e2.message !== "gone" && setBad(true));
          }, 80);
      },
      { rootMargin: "300px" },
    );
    see.observe(box.current);
    return () => {
      gone = true;
      see.disconnect();
    };
  }, [page.src, page.n]);

  const s = shape(page, desk, image);
  // The sheet fits a box three wide and four high.
  const k = Math.min(3 / s.w, 4 / s.h);
  return (
    <span ref={box} className="relative grid aspect-3/4 w-full place-items-center">
      <Sheet page={page} desk={desk} image={image} place={place} url={url} wait={!!page.src && !bad} style={{ width: `${((s.w * k) / 3) * 100}%` }}>
        {page.items?.map((v) => (
          // eslint-disable-next-line @next/next/no-img-element -- made on this device
          <img key={v.id} src={v.data} alt="" draggable={false} className="absolute max-w-none" style={itemPlace(v, s)} />
        ))}
      </Sheet>
    </span>
  );
}

export const itemPlace = (v: Item, s: { w: number; h: number }) => ({ left: `${v.x * 100}%`, top: `${v.y * 100}%`, width: `${((v.size * Math.min(s.w, s.h)) / s.w) * 100}%`, aspectRatio: `1 / ${v.ratio}`, transform: `translate(-50%, -50%) rotate(${v.rot}deg)` });

/** One page as it will be: its picture, watermark and number, and what is laid on it. */
export function Sheet({ page, desk, image, place, url, wait, style, children }: { page: Page; desk: Desk; image: boolean; place: number; url: string | null; wait: boolean; style: React.CSSProperties; children?: ReactNode }) {
  const s = shape(page, desk, image);
  const at = s.at ?? { x: 0, y: 0, w: s.w, h: s.h };
  const side = page.turn % 180 !== 0;
  const text = numberText(desk.numbers, place, desk.pages.length);
  const { stamp, numbers } = desk;
  const mark = stamp.on ? stamp.text.trim() : "";
  const wide = (s.w * stamp.size) / 100 / (stamp.many ? 2.4 : 1);
  const spots = stamp.many ? [[0.25, 0.2], [0.75, 0.35], [0.25, 0.5], [0.75, 0.65], [0.25, 0.8]] : [[0.5, 0.5]];
  const angle = stamp.slant ? (stamp.many ? -30 : (-Math.atan2(s.h, s.w) * 180) / Math.PI) : 0;
  return (
      <span className="relative block overflow-hidden bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_4px_rgb(0_0_0/0.14)]" style={{ ...style, aspectRatio: `${s.w} / ${s.h}` }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
          <img
            src={url}
            alt=""
            draggable={false}
            className="absolute max-w-none select-none"
            style={{ width: `${((side ? at.h : at.w) / s.w) * 100}%`, height: `${((side ? at.w : at.h) / s.h) * 100}%`, left: `${((at.x + at.w / 2) / s.w) * 100}%`, top: `${((at.y + at.h / 2) / s.h) * 100}%`, transform: `translate(-50%, -50%) rotate(${page.turn}deg)` }}
          />
        ) : wait ? (
          <Loader2 className="absolute inset-0 m-auto size-5 animate-spin text-neutral-400" />
        ) : null}
        {(text || mark) && (
          <svg viewBox={`0 0 ${s.w} ${s.h}`} className="absolute inset-0 size-full" aria-hidden>
            {mark && spots.map(([x, y], i) => <text key={i} x={x * s.w} y={y * s.h} textAnchor="middle" dominantBaseline="middle" textLength={wide} lengthAdjust="spacingAndGlyphs" fontSize={Math.min(s.h / 3, wide / Math.max(2, mark.length * 0.55))} fontWeight="600" fill={stamp.colour} opacity={stamp.ink / 100} transform={`rotate(${angle} ${x * s.w} ${y * s.h})`}>{mark}</text>)}
            {text && <text x={numbers.at[1] === "l" ? 28 : numbers.at[1] === "r" ? s.w - 28 : s.w / 2} y={numbers.at[0] === "t" ? 36 : s.h - 24} textAnchor={numbers.at[1] === "l" ? "start" : numbers.at[1] === "r" ? "end" : "middle"} fontSize={Math.max(numbers.size, s.w / 26)} fontWeight="600" fill="#111">{text}</text>}
          </svg>
        )}
        {children}
      </span>
  );
}

type Drag = { ids: Set<string>; to: number; x: number; y: number };

/** All pages in order. Press to choose; drag (on a phone: hold, then drag) or Alt + arrows to move. */
export function PageGrid({ desk, sources, chosen, onChoose, onMove, onDrop, locale, T }: { desk: Desk; sources: Map<string, Source>; chosen: ReadonlySet<string>; onChoose: (next: Set<string>) => void; onMove: (ids: Set<string>, to: number) => void; onDrop: () => void; locale: Locale; T: PdfText }) {
  const P = T.pages;
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const live = useRef<Drag | null>(null);
  const from = useRef<{ id: string; x: number; y: number; touch: boolean; hold: number } | null>(null);
  const last = useRef<string | null>(null);
  const dragged = useRef(false);
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  const many = sources.size > 1;

  const put = (d: Drag | null) => {
    live.current = d;
    setDrag(d);
  };
  const begin = (x: number, y: number) => {
    const f = from.current;
    if (!f) return;
    dragged.current = true;
    const ids = chosen.has(f.id) ? new Set(chosen) : new Set([f.id]);
    put({ ids, to: desk.pages.findIndex((p) => p.id === f.id), x, y });
  };
  const over = (x: number, y: number) => {
    const d = live.current;
    const box = list.current;
    if (!d || !box) return;
    let to = d.to;
    let near = Infinity;
    [...box.children].forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const far = Math.hypot(x - (r.left + r.width / 2), (y - (r.top + r.height / 2)) * 1.4);
      if (far < near) [near, to] = [far, x > r.left + r.width / 2 ? i + 1 : i];
    });
    put({ ...d, to, x, y });
  };
  useEffect(() => {
    // Once a page is held, the finger moves it, not the screen.
    const box = list.current;
    const still = (e: TouchEvent) => live.current && e.preventDefault();
    box?.addEventListener("touchmove", still, { passive: false });
    return () => box?.removeEventListener("touchmove", still);
  }, []);
  const on = !!drag;
  useEffect(() => {
    if (!on) return;
    // Near the edge of the screen the list runs on.
    const id = window.setInterval(() => {
      const y = live.current?.y ?? 200;
      const h = window.innerHeight;
      const by = y < 130 ? -14 : y > h - 130 ? 14 : 0;
      if (by) window.scrollBy(0, by);
    }, 16);
    return () => window.clearInterval(id);
  }, [on]);

  const down = (e: RPointerEvent, id: string) => {
    if (e.button) return;
    dragged.current = false;
    const { clientX: x, clientY: y } = e;
    const touch = e.pointerType !== "mouse";
    from.current = { id, x, y, touch, hold: touch ? window.setTimeout(() => (navigator.vibrate?.(12), begin(x, y)), 280) : 0 };
    if (!touch) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    const f = from.current;
    if (!f) return;
    if (live.current) return over(e.clientX, e.clientY);
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 7) return;
    if (f.touch) stop();
    else begin(e.clientX, e.clientY);
  };
  const stop = () => {
    window.clearTimeout(from.current?.hold);
    from.current = null;
    put(null);
  };
  const up = () => {
    const d = live.current;
    stop();
    if (d) onMove(d.ids, d.to);
  };
  const press = (id: string, i: number, range: boolean) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    const next = new Set(chosen);
    const start = range && last.current ? desk.pages.findIndex((p) => p.id === last.current) : -1;
    if (start >= 0) for (let j = Math.min(start, i); j <= Math.max(start, i); j++) next.add(desk.pages[j].id);
    else if (!next.delete(id)) next.add(id);
    last.current = id;
    onChoose(next);
  };
  const key = (e: KeyboardEvent, id: string, i: number) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (e.altKey && step) {
      e.preventDefault();
      onMove(new Set([id]), step < 0 ? Math.max(0, i - 1) : Math.min(desk.pages.length, i + 2));
    } else if (e.key === "Delete" && chosen.size) onDrop();
    else if (step && !e.shiftKey) {
      e.preventDefault();
      (list.current?.children[i + step]?.querySelector("button") as HTMLElement | null)?.focus();
    }
  };

  return (
    <>
      <ol ref={list} aria-label={P.label} onContextMenu={(e) => from.current?.touch && e.preventDefault()} className={cn("grid select-none grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-4 xl:grid-cols-5", drag && "cursor-grabbing")}>
        {desk.pages.map((p, i) => {
          const s = sources.get(p.src);
          const name = !s ? P.blank : many ? fill(P.from, { file: s.name, n: n(p.n + 1) }) : fill(P.page, { n: n(p.n + 1) });
          const yes = chosen.has(p.id);
          return (
            <li key={p.id} data-page={p.n} data-turn={p.turn} className="relative">
              {drag && (drag.to === i || (drag.to === i + 1 && i === desk.pages.length - 1)) && <span aria-hidden className={cn("absolute inset-y-1 z-10 w-1 rounded-full bg-foreground", drag.to === i ? "-left-1.5" : "-right-1.5")} />}
              <button
                type="button"
                aria-pressed={yes}
                aria-label={`${fill(P.page, { n: n(i + 1) })}: ${name}`}
                onClick={(e) => press(p.id, i, e.shiftKey)}
                onKeyDown={(e) => key(e, p.id, i)}
                onPointerDown={(e) => down(e, p.id)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={stop}
                className={cn("flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-transparent p-2 pb-1.5 transition-colors hover:bg-muted [-webkit-touch-callout:none]", yes && "border-foreground bg-muted", drag?.ids.has(p.id) && "opacity-35")}
              >
                <Picture page={p} desk={desk} image={s?.kind === "image"} place={i} />
                <span className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <b className="tabular-nums text-foreground">{n(i + 1)}</b>
                  {many && <span className="truncate">{s?.name ?? P.blank}</span>}
                </span>
              </button>
              <span aria-hidden className={cn("pointer-events-none absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full border-2 bg-white/90", yes ? "border-foreground bg-foreground text-background" : "border-black/25 text-transparent")}><Check className="size-3.5" /></span>
            </li>
          );
        })}
      </ol>
      {drag && <span aria-hidden className="pointer-events-none fixed z-50 grid h-10 min-w-10 -translate-x-1/2 -translate-y-14 place-items-center rounded-xl bg-foreground px-3 text-sm font-bold text-background shadow-float" style={{ left: drag.x, top: drag.y }}>{n(drag.ids.size)}</span>}
    </>
  );
}
