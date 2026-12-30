"use client";

import { useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Copy, Download, FileDown, ImageDown, Redo2, RotateCcw, Undo2 } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { drawResultCard, type CardData } from "@/lib/browser/result-card";
import { saveFile } from "@/lib/browser/zip";
import { formatDate, type Locale } from "@/lib/i18n/config";
import type { ResultToolText } from "@/lib/i18n/result-tools";
import { cn } from "@/lib/utils";

import { SaveRow } from "../base/make-bar";
import { Field, iconBtn, Input, softBtn } from "../base/parts";

export const card = "rounded-3xl bg-card shadow-soft";
export const cell = "h-11 rounded-xl border border-border bg-background px-2 text-base outline-none transition focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10 lg:h-10 lg:text-sm";

/** Two or three choices in a row. */
export function Pick<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: readonly (readonly [K, string])[]; onChange: (k: K) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-2xl bg-muted p-1">
      {options.map(([k, name]) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)} className="min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-soft lg:min-h-9">
          {name}
        </button>
      ))}
    </div>
  );
}

type Work = { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void };
/** The work at the left, its result beside it; phones have the result in a bar that stays in sight. */
export function ResultFrame({ L, work, onReset, result, data, choices, children, aside, locale, ready }: {
  L: ResultToolText;
  work: Work;
  onReset: () => void;
  /** Short, for the bar of phones. */
  result: { label: string; value: string } | null;
  data: CardData | null;
  choices: ReactNode;
  children: ReactNode;
  aside: ReactNode;
  locale: Locale;
  ready: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const now = data && { ...data, name: name.trim() };
  const file = data ? `${data.title}${name.trim() ? ` - ${name.trim()}` : ""}`.replace(/[\\/:*?"<>|]+/g, " ") : "result";
  const picture = async () => {
    if (!now || busy) return;
    setBusy(true);
    try {
      const blob = await drawResultCard(now, document.documentElement.classList.contains("dark"));
      const f = new File([blob], `${file}.png`, { type: "image/png" });
      // Phones can send it straight on; elsewhere it is saved.
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }).catch((e: Error) => { if (e.name !== "AbortError") saveFile(blob, f.name, f.type); });
      else saveFile(blob, f.name, f.type);
      setSaving(false);
    } catch {
      toast(L.failSave);
    }
    setBusy(false);
  };
  const copy = () => {
    if (!now) return;
    const text = [now.name || null, `${now.title}: ${now.label} ${now.value}`, now.sub, ...now.lines.map(([a, b]) => `${a}: ${b}`)].filter(Boolean).join("\n");
    void navigator.clipboard.writeText(text).then(() => (toast(L.copied), setSaving(false)), () => toast(L.failSave));
  };
  const reset = async () => {
    if (!data || (await confirmNow({ title: L.startAsk, text: L.startText, confirmLabel: L.startOver }))) onReset();
  };
  return (
    <div data-results data-ready={ready || undefined}>
      {printing && now && (
        <PdfDocument filename={file} onDone={() => setPrinting(false)}>
          <h1>{now.title}</h1>
          <p className="pdf-meta">{[now.name, formatDate(new Date(), locale)].filter(Boolean).join(" · ")}</p>
          <div className="pdf-box pdf-stat"><b>{now.label} {now.value}</b><span>{now.sub}</span></div>
          <table className="pdf-table"><tbody>{now.lines.map(([a, b], i) => <tr key={i}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
          <div className="pdf-foot"><span>{now.note}</span><span>nirdeshona.com</span></div>
        </PdfDocument>
      )}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className={cn(card, "flex flex-wrap items-center gap-2 p-2.5")}>
            {choices}
            <div className="ml-auto flex">
              <button type="button" className={iconBtn} disabled={!work.canUndo} onClick={work.undo} aria-label={L.undo} title={L.undo}><Undo2 className="size-5" /></button>
              <button type="button" className={cn(iconBtn, "max-sm:hidden")} disabled={!work.canRedo} onClick={work.redo} aria-label={L.redo} title={L.redo}><Redo2 className="size-5" /></button>
              <button type="button" className={iconBtn} onClick={() => void reset()} aria-label={L.startOver} title={L.startOver}><RotateCcw className="size-5" /></button>
            </div>
          </div>
          {children}
        </div>
        <aside className="mt-4 flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:mt-0 lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-3xl">
          {aside}
          <button type="button" data-save-result disabled={!data} onClick={() => setSaving(true)} className={cn(softBtn, "shrink-0 bg-card max-lg:hidden")}><Download className="size-4" /> {L.save}</button>
          <p className="px-1 text-xs text-muted-foreground">{L.saved}</p>
        </aside>
      </div>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:h-16 lg:hidden" />
      <nav data-studio-bar aria-label={L.save} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_auto] border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <p className="flex h-15 items-baseline gap-2 self-center px-4 pt-3" aria-live="polite">
          <span className="text-sm text-muted-foreground">{result?.label ?? L.gpa}</span>
          <span className="text-2xl font-bold tabular-nums">{result?.value ?? "—"}</span>
        </p>
        <button type="button" disabled={!data} onClick={() => setSaving(true)} className="flex h-15 flex-col items-center justify-center gap-0.5 bg-primary px-8 text-xs font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"><Download className="size-5" /> {L.saveShort}</button>
      </nav>
      <Overlay open={saving} onClose={() => setSaving(false)} side="bottom" title={L.save} closeLabel={L.close}>
        <div className="flex flex-col gap-2 p-4">
          <Field label={L.nameLabel} className="mb-2"><Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></Field>
          <SaveRow icon={ImageDown} name={L.cardImage} text={L.cardImageText} onClick={() => void picture()} busy={busy} />
          <SaveRow icon={FileDown} name={L.pdf} text={L.pdfText} onClick={() => (setSaving(false), setPrinting(true))} />
          <SaveRow icon={Copy} name={L.copy} text={L.copyText} onClick={copy} />
        </div>
      </Overlay>
    </div>
  );
}

export function Big({ label, value, sub, bad }: { label: string; value: string; sub: ReactNode; bad?: boolean }) {
  return (
    <section data-result className={cn(card, "p-5")} aria-live="polite">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className={cn("font-display font-bold leading-tight tabular-nums", bad ? "text-3xl text-danger" : "text-6xl")}>{value}</p>
      <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{sub}</div>
    </section>
  );
}
