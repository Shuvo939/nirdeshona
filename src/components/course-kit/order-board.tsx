"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { ChevronDown, ChevronUp, GripVertical, X } from "@/components/icons";
import { letterAt } from "@/lib/course-kit/order-set";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const T = {
  bn: { pool: "বাক্যগুলো", mine: "তোমার সাজানো", tap: "যেটি আগে আসবে, আগে সেটিতে চাপ দাও। প্রতিটি চাপে পরের নম্বর বসে।", empty: "এখানে তোমার সাজানো বাক্যগুলো আসবে।", up: "ওপরে তোলো", down: "নিচে নামাও", out: "সরাও", drag: "টেনে সরাও", place: "{n} নম্বরে" },
  en: { pool: "Sentences", mine: "Your order", tap: "Tap the sentence that comes first, then the next one. Each tap gives the next number.", empty: "The sentences you place come here.", up: "Move up", down: "Move down", out: "Take out", drag: "Drag to move", place: "number {n}" },
};

/** A word of a sentence to mark (`at`: the sentence), and the word before it that it leans on. */
export type Pull = { at: number; word: string; to: number; toWord: string; ok?: boolean };

function Marked({ text, words }: { text: string; words: { w: string; id: string; tone: string }[] }) {
  // Each word once, the first time it stands in the sentence.
  let rest = text;
  const out: React.ReactNode[] = [];
  const found = words.map((x) => ({ ...x, i: text.indexOf(x.w) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i || b.w.length - a.w.length);
  let at = 0;
  for (const x of found) {
    if (x.i < at) continue;
    out.push(rest.slice(0, x.i - at), <mark key={x.id} data-pull={x.id} className={cn("rounded-md px-1 font-bold text-foreground", x.tone)}>{x.w}</mark>);
    rest = text.slice(x.i + x.w.length);
    at = x.i + x.w.length;
  }
  out.push(rest);
  return <>{out}</>;
}

/**
 * Sentences to put in order: tap them one after another (each gets the next number), then drag or use the arrows to move one.
 * `order` holds the sentences placed so far, by their place in `sentences`. With `pulls`, the words that tie a sentence to an earlier
 * one are marked and joined by an arrow, where the earlier one really stands above.
 */
export function OrderBoard({ sentences, order, onChange, pulls = [], locale }: { sentences: string[]; order: number[]; onChange: (order: number[]) => void; pulls?: Pull[]; locale: Locale }) {
  const t = T[locale];
  const n = (x: number) => formatNumber(x, locale);
  const list = useRef<HTMLOListElement>(null);
  const [held, setHeld] = useState<number | null>(null);
  const toggle = (i: number) => onChange(order.includes(i) ? order.filter((x) => x !== i) : [...order, i]);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  // Dragged by its handle: it takes the place of the row under the finger.
  const over = (y: number, i: number) => {
    const rows = [...(list.current?.children ?? [])];
    const to = rows.findIndex((r) => {
      const b = r.getBoundingClientRect();
      return y < b.bottom;
    });
    const from = order.indexOf(i);
    const target = to < 0 ? order.length - 1 : to;
    if (target === from) return;
    // Only past the middle of the other row, or two rows of unlike height would swap back and forth.
    const b = rows[target].getBoundingClientRect();
    if (target > from ? y > b.top + b.height / 2 : y < b.top + b.height / 2) move(from, target);
  };

  const shown = pulls.filter((p) => order.includes(p.at) && order.includes(p.to));
  const box = useRef<HTMLDivElement>(null);
  const [arcs, setArcs] = useState<{ key: string; d: string; tip: string; ok: boolean }[]>([]);
  const drawn = JSON.stringify([order, shown.map((p) => [p.at, p.to, p.ok !== false && order.indexOf(p.to) < order.indexOf(p.at)])]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const o = el.getBoundingClientRect();
      const [, all] = JSON.parse(drawn) as [number[], [number, number, boolean][]];
      setArcs(
        all.flatMap(([at, to, ok]) => {
          const a = el.querySelector(`[data-pull="${at}>"]`)?.getBoundingClientRect();
          const b = el.querySelector(`[data-pull="${at}<"]`)?.getBoundingClientRect();
          if (!a || !b) return [];
          const down = b.top < a.top;
          const x1 = a.left - o.left + Math.min(a.width / 2, 24);
          const y1 = (down ? a.top : a.bottom) - o.top;
          const x2 = b.left - o.left + Math.min(b.width / 2, 24);
          const y2 = (down ? b.bottom : b.top) - o.top;
          const mid = (y1 + y2) / 2;
          return [{ key: `${at}-${to}`, ok, d: `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`, tip: `M${x2 - 5} ${y2 + (down ? 7 : -7)}L${x2} ${y2}L${x2 + 5} ${y2 + (down ? 7 : -7)}` }];
        }),
      );
    };
    draw();
    const w = new ResizeObserver(draw);
    w.observe(el);
    return () => w.disconnect();
  }, [drawn]);

  const small = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-25";
  const words = (i: number) => shown.flatMap((p) => [...(p.at === i ? [{ w: p.word, id: `${p.at}>`, tone: "bg-warning-soft" }] : []), ...(p.to === i ? [{ w: p.toWord, id: `${p.at}<`, tone: "bg-success-soft" }] : [])]);
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start" data-order-board>
      <section>
        <h3 className="font-bold">{t.pool}</h3>
        <p className="mb-2 text-sm text-muted-foreground">{t.tap}</p>
        <ul className="flex flex-col gap-1.5">
          {sentences.map((s, i) => {
            const at = order.indexOf(i);
            return (
              <li key={i}>
                <button type="button" aria-pressed={at >= 0} aria-label={`(${letterAt(i)}) ${s}${at >= 0 ? `, ${t.place.replace("{n}", n(at + 1))}` : ""}`} onClick={() => toggle(i)} className={cn("flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.99]", at >= 0 ? "border-transparent bg-muted/60 text-muted-foreground" : "border-border hover:bg-muted/40")}>
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", at >= 0 ? "bg-foreground text-background" : "bg-muted")}>{at >= 0 ? n(at + 1) : letterAt(i)}</span>
                  <span lang="en" className="min-w-0 flex-1 text-[16px] leading-relaxed">{s}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h3 className="font-bold">{t.mine}</h3>
        <p className="mb-2 text-sm tabular-nums text-muted-foreground" lang="en">{order.length ? order.map((i, k) => `${k + 1}-${letterAt(i)}`).join("  ") : t.empty}</p>
        <div ref={box} className="relative">
          <ol ref={list} className="flex flex-col gap-1.5" data-order-mine>
            {order.map((i, k) => (
              <li key={i} className={cn("flex items-start gap-1.5 rounded-2xl border border-border bg-card py-2 pl-1.5 pr-1.5", held === i && "relative z-10 shadow-hover")}>
                <span
                  className="grid h-9 w-8 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground active:cursor-grabbing"
                  title={t.drag}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setHeld(i);
                  }}
                  onPointerMove={(e) => held === i && over(e.clientY, i)}
                  onPointerUp={() => setHeld(null)}
                  onPointerCancel={() => setHeld(null)}
                >
                  <GripVertical className="size-4" />
                </span>
                <span lang="en" className="min-w-0 flex-1 py-1 text-[16px] leading-relaxed"><b className="mr-1 text-muted-foreground">{letterAt(i)}</b> <Marked text={sentences[i]} words={words(i)} /></span>
                <span className="flex shrink-0 max-sm:flex-col sm:items-center">
                  <button type="button" disabled={k === 0} onClick={() => move(k, k - 1)} aria-label={`${letterAt(i)}: ${t.up}`} className={cn(small, "max-sm:size-7")}><ChevronUp className="size-4" /></button>
                  <button type="button" disabled={k === order.length - 1} onClick={() => move(k, k + 1)} aria-label={`${letterAt(i)}: ${t.down}`} className={cn(small, "max-sm:size-7")}><ChevronDown className="size-4" /></button>
                  <button type="button" onClick={() => toggle(i)} aria-label={`${letterAt(i)}: ${t.out}`} className={cn(small, "max-sm:hidden")}><X className="size-4" /></button>
                </span>
              </li>
            ))}
          </ol>
          <svg className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible" aria-hidden>
            {held === null && arcs.map((a) => (
              <g key={a.key} fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className={a.ok ? "text-success" : "text-danger"}>
                <path d={a.d} strokeDasharray={a.ok ? undefined : "5 5"} />
                <path d={a.tip} />
              </g>
            ))}
          </svg>
        </div>
      </section>
    </div>
  );
}
