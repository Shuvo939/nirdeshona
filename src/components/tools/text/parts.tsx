"use client";

import { useRef, useState, type ReactNode } from "react";

import { Copy, FileDown, FileText, FileType, FolderOpen, Share2 } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { Overlay } from "@/components/ui/sheet";
import { toast } from "@/components/community/toast";
import { openText, TEXT_TYPES, type OpenedText } from "@/lib/browser/text-files";
import { saveFile } from "@/lib/browser/zip";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { DOCX_TYPE } from "@/lib/tools/cv/docx";
import { blocksOf, paperDocx, type Block } from "@/lib/tools/writing/paper";
import { cn } from "@/lib/utils";

import { SaveRow } from "../base/make-bar";
import { iconBtn } from "../base/parts";

export const card = "rounded-3xl bg-card shadow-soft";
export const toggle = "inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium";

export const copyText = (text: string, L: TextStudioText) => void navigator.clipboard.writeText(text).then(() => toast(L.copied), () => toast(L.failed));

/** Two or three views in a row. */
export function Pick<K extends string>({ label, value, options, onChange, className }: { label: string; value: K; options: readonly (readonly [K, ReactNode])[]; onChange: (k: K) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-2xl bg-muted p-1", className)}>
      {options.map(([k, name]) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)} className="min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-soft lg:min-h-9">
          {name}
        </button>
      ))}
    </div>
  );
}

/** Opens a .txt or .docx, by the button or by dropping it on what's inside. */
export function useTextFile(L: TextStudioText, onText: (o: OpenedText) => void, how: { convert?: boolean } = {}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = async (f?: File) => {
    if (!f) return;
    try {
      onText(await openText(f, how));
    } catch (e) {
      toast((e as Error).message === "big" ? L.openBig : L.openBad);
    }
  };
  return {
    over,
    drop: {
      onDragOver: (e: React.DragEvent) => e.dataTransfer.types.includes("Files") && (e.preventDefault(), setOver(true)),
      onDragLeave: () => setOver(false),
      onDrop: (e: React.DragEvent) => {
        setOver(false);
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        void take(e.dataTransfer.files[0]);
      },
    },
    button: (
      <>
        <input ref={input} type="file" accept={TEXT_TYPES} hidden data-open-text onChange={(e) => (void take(e.target.files?.[0]), (e.target.value = ""))} />
        <button type="button" className={iconBtn} onClick={() => input.current?.click()} aria-label={L.open} title={L.open}>
          <FolderOpen className="size-5" />
        </button>
      </>
    ),
  };
}

const TAG = { h1: "h1", h2: "h2" } as const;
/** The written page, on the screen and on paper. */
export function Paper({ blocks }: { blocks: Block[] }) {
  return blocks.map((b, i) => {
    const inner = b.spans.map((s, k) => (s.b ? <strong key={k}>{s.t}</strong> : s.i ? <em key={k}>{s.t}</em> : s.t));
    if (b.kind === "gap") return <div key={i} className="h-[0.7em]" />;
    if (b.kind === "li" || b.kind === "ol") return <div key={i} className="flex gap-[0.6em] pl-[0.6em]"><span aria-hidden={b.kind === "li"}>{b.n ?? "•"}</span><span className="min-w-0">{inner}</span></div>;
    const T = b.kind === "p" ? "p" : TAG[b.kind];
    return <T key={i} className={b.kind === "h1" ? "text-[1.5em] font-bold leading-snug" : b.kind === "h2" ? "text-[1.2em] font-bold leading-snug" : undefined}>{inner}</T>;
  });
}

/** The ways of taking a text home. `text` is a function so that a long text isn't built before it's asked for. */
export function SaveText({ open, onClose, L, name, text, marked = "" }: { open: boolean; onClose: () => void; L: TextStudioText; name: string; text: string; /** The same with its light marks, for Word and PDF. */ marked?: string }) {
  const [printing, setPrinting] = useState(false);
  const file = (name || L.file).replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 60) || L.file;
  const done = (fn: () => void) => () => (fn(), onClose());
  const page = marked || text;
  const [canShare] = useState(() => typeof navigator !== "undefined" && "share" in navigator);
  return (
    <>
      {printing && (
        <PdfDocument filename={file} onDone={() => setPrinting(false)}>
          <div style={{ fontSize: "11.5pt", lineHeight: 1.75, whiteSpace: "pre-wrap" }}><Paper blocks={blocksOf(page)} /></div>
        </PdfDocument>
      )}
      <Overlay open={open} onClose={onClose} side="bottom" title={L.saveHow} closeLabel={L.close}>
        <div className="flex flex-col gap-2 p-4">
          <SaveRow icon={FileType} name={L.word} text={L.wordText} onClick={done(() => saveFile(paperDocx(page), `${file}.docx`, DOCX_TYPE))} />
          <SaveRow icon={FileDown} name={L.pdf} text={L.pdfText} onClick={done(() => setPrinting(true))} />
          <SaveRow icon={FileText} name={L.txt} text={L.txtText} onClick={done(() => saveFile(text, `${file}.txt`, "text/plain;charset=utf-8"))} />
          <SaveRow icon={Copy} name={L.copyAll} text={L.copyAllText} onClick={done(() => copyText(text, L))} />
          {canShare && <SaveRow icon={Share2} name={L.share} text={L.shareText} onClick={done(() => void navigator.share({ text }).catch(() => {}))} />}
        </div>
      </Overlay>
    </>
  );
}
