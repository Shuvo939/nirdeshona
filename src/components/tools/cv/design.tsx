"use client";

import { startTransition, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Check } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { isBlank, type Doc, type Look } from "@/lib/tools/cv/model";
import { sheetOf } from "@/lib/tools/cv/paper";
import { dress, lookOf, machineReads, templateOf, templatesFor, TONES, type Template, type Tone } from "@/lib/tools/cv/templates";
import { sample } from "@/lib/tools/cv/words";
import { cn } from "@/lib/utils";

import { fill } from "../base/parts";
import { pill, Strip } from "./controls";
import { PhotoPanel } from "./photo-panel";
import { FirstPage, Fit } from "./sheet";
import { SheetPanel } from "./sheet-panel";
import { StylePanel, type Scope } from "./style-panel";
import type { Change } from "./write";

export type DesignPart = "templates" | "words" | "photo" | "sheet";
type Want = "all" | Tone | "two" | "ats";
const fits = (t: Template, want: Want) => want === "all" || (want === "two" ? t.side !== "none" : want === "ats" ? machineReads(t) : t.tones.includes(want));

/** The parts of the design panel, always in sight at its top. */
export function DesignTabs({ part, setPart, T }: { part: DesignPart; setPart: (p: DesignPart) => void; T: CvText }) {
  return (
    <div role="group" aria-label={T.tabs.design} className="grid grid-cols-4 gap-1 rounded-xl bg-card p-1 lg:bg-muted">
      {(["templates", "words", "photo", "sheet"] as const).map((p) => (
        <button key={p} type="button" data-design={p} aria-pressed={part === p} onClick={() => setPart(p)} className="min-h-11 rounded-lg px-1 text-[0.8rem] font-semibold leading-tight text-muted-foreground transition aria-pressed:bg-foreground/10 aria-pressed:text-foreground lg:min-h-9 lg:text-xs lg:aria-pressed:bg-card lg:aria-pressed:shadow-soft">{T.design.parts[p]}</button>
      ))}
    </div>
  );
}

/** What was written a moment ago: a list of small pages is not drawn again for each letter. */
function useRested(doc: Doc): Doc {
  const [d, setD] = useState(doc);
  const now = d.id === doc.id ? d : doc;
  useEffect(() => {
    const id = window.setTimeout(() => startTransition(() => setD(doc)), 700);
    return () => window.clearTimeout(id);
  }, [doc]);
  return now;
}

/** The look: ready templates with the person's own words, the style of each part, the photo and the paper. */
export function DesignPanel({ doc, change, part, scope, setScope, onPhoto, onSign, onDeclare, locale, T }: { doc: Doc; change: Change; part: DesignPart; scope: Scope; setScope: (s: Scope) => void; onPhoto: (file?: File) => void; onSign: () => void; onDeclare: () => void; locale: Locale; T: CvText }) {
  const L = T.look;
  const set = (to: Partial<Look>, tag?: string) => change((d) => ({ ...d, look: { ...d.look, ...to } }), tag);
  const now = templateOf(doc.look.template, doc.kind);
  // An empty page tells nothing about a template: until something is written the example stands in.
  const words = useRested(doc);
  const shown = useMemo(() => (isBlank(words) ? sample(words) : words), [words]);
  const [want, setWant] = useState<Want>("all");
  const all = templatesFor(doc.kind);
  const wants = (["all", ...TONES, "two", "ats"] as Want[]).filter((w) => (w !== "ats" || doc.kind === "cv") && (w === "all" || all.some((t) => fits(t, w))));
  const chosen = wants.includes(want) ? want : "all";
  const list = all.filter((t) => fits(t, chosen));
  if (part === "words") return <StylePanel doc={doc} change={change} scope={scope} setScope={setScope} locale={locale} T={T} />;
  if (part === "photo") return <PhotoPanel doc={doc} change={change} set={set} onPhoto={onPhoto} onSign={onSign} onDeclare={onDeclare} locale={locale} T={T} />;
  if (part === "sheet") return <div className="flex flex-col gap-5"><SheetPanel look={doc.look} template={lookOf(doc)} set={set} T={T} /></div>;
  return (
    <section aria-label={L.templates}>
      <Strip label={L.filter} now={chosen} T={T}>
        {wants.map((w) => <button key={w} type="button" data-want={w} aria-pressed={chosen === w} onClick={() => setWant(w)} className={pill}>{L.wants[w]}</button>)}
      </Strip>
      <p className="my-3 text-xs text-muted-foreground" aria-live="polite">{fill(L.count, { n: new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(list.length) })} {L.safe}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {list.map((t) => {
          const on = t.id === now.id;
          return (
            <li key={t.id} className="[contain-intrinsic-size:auto_16rem] [content-visibility:auto]">
              <button type="button" aria-pressed={on} data-template={t.id} onClick={() => change((d) => ({ ...d, look: dress(d.look, t.id) }))} className="group block w-full text-left">
                <span className={cn("relative block overflow-hidden rounded-xl border bg-white transition", on ? "border-foreground ring-2 ring-foreground" : "border-border group-hover:border-foreground/40")}>
                  <span aria-hidden className="pointer-events-none block aspect-[210/250] overflow-hidden">
                    <Seen><Fit wide={sheetOf(shown.look).w}><FirstPage doc={shown} template={t.id} /></Fit></Seen>
                  </span>
                  {on && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-foreground text-background"><Check className="size-4" /></span>}
                </span>
                <span className="mt-1.5 block text-sm font-semibold leading-snug">{locale === "bn" ? t.bn : t.en}</span>
                <span className="block text-xs leading-snug text-muted-foreground">{locale === "bn" ? t.bnFor : t.enFor}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Draws what is in it once it comes near the screen: a dozen pages at once is too much for a slow phone. */
function Seen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && startTransition(() => setSeen(true)), { rootMargin: "120px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return <span ref={ref} className="block size-full">{seen && children}</span>;
}
