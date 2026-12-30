"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

import { ChevronDown, ChevronUp, Copy, EyeOff, Pencil } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { MAX, move, uid, type Doc } from "@/lib/tools/cv/model";
import { cn } from "@/lib/utils";

import { fill } from "../base/parts";
import { partName } from "./style-panel";
import type { Change } from "./write";

/** The little toolbar by the section that was pressed on the page: write, move, hide, make another. */
export function PartTools({ id, doc, change, onWrite, onGone, onNew, box, drawn, zoom, locale, T }: { id: string; doc: Doc; change: Change; onWrite: () => void; onGone: () => void; onNew: (id: string) => void; /** The pages. */ box: RefObject<HTMLElement | null>; /** The pages are of this very document. */ drawn: boolean; zoom: number; locale: Locale; T: CvText }) {
  const D = T.design.tools;
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const i = doc.sections.findIndex((s) => s.id === id);
  const s = doc.sections[i];
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !drawn) return;
    const see = () => {
      const part = el.querySelector(`.cvx-live [data-part="${id}"]`);
      if (!part) return setAt(null);
      const [p, b, page] = [part.getBoundingClientRect(), el.getBoundingClientRect(), part.closest("article")!.getBoundingClientRect()];
      setAt({ top: Math.max(4, p.top - b.top), right: Math.max(0, b.right - page.right + 3) });
    };
    see();
    const ro = new ResizeObserver(see);
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, doc, drawn, zoom, box]);
  if (!s || !at) return null;
  const swap = (to: number) => change((d) => ({ ...d, sections: move(d.sections, i, to) }));
  const another = () => {
    const next = { ...s, id: uid(), title: `${partName(s, doc.lang, T)} ${D.copied}`.slice(0, 80) };
    change((d) => ({ ...d, sections: [...d.sections.slice(0, i + 1), next, ...d.sections.slice(i + 1)] }));
    onNew(next.id);
  };
  const btn = "grid size-7.5 place-items-center rounded-lg hover:bg-white/15 disabled:opacity-35";
  return (
    <div role="toolbar" aria-orientation="vertical" aria-label={fill(D.label, { name: partName(s, locale, T) })} data-part-tools={id} onClick={(e) => e.stopPropagation()} style={at} className={cn("absolute z-10 flex flex-col items-center rounded-xl bg-zinc-900 p-0.5 text-white shadow-float")}>
      <button type="button" className={btn} onClick={onWrite} aria-label={D.write} title={D.write}><Pencil className="size-4" /></button>
      <button type="button" className={btn} disabled={i === 0} onClick={() => swap(i - 1)} aria-label={D.up} title={D.up}><ChevronUp className="size-4" /></button>
      <button type="button" className={btn} disabled={i === doc.sections.length - 1} onClick={() => swap(i + 1)} aria-label={D.down} title={D.down}><ChevronDown className="size-4" /></button>
      <button type="button" className={btn} disabled={doc.sections.length >= MAX.sections} onClick={another} aria-label={D.copy} title={D.copy}><Copy className="size-4" /></button>
      <button type="button" className={btn} onClick={() => (change((d) => ({ ...d, sections: d.sections.map((x) => (x.id === id ? { ...x, hidden: true } : x)) })), onGone())} aria-label={D.hide} title={D.hide}><EyeOff className="size-4" /></button>
    </div>
  );
}
