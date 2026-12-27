"use client";

import { Check, Download, FileText, ImageDown, Loader2, Printer, RotateCcw, Share2 } from "@/components/icons";
import { useRef, useState, type ReactNode } from "react";

import { PdfDocument } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import { loadHtmlToImage } from "@/lib/browser/libs";

export function ResultActions({
  shareText,
  shareUrl,
  retakeHref,
  labels,
  pdf,
  pdfName,
  extra,
}: {
  shareText: string;
  shareUrl: string;
  retakeHref: string | null;
  labels: { share: string; pdf: string; retake: string; copied: string; download: string; image: string; imageHint: string; pdfHint: string; print: string };
  /** The result PDF preset (components/pdf/result-pdf). */
  pdf: ReactNode;
  pdfName: string;
  /** More buttons at the end (e.g. the owner's delete). */
  extra?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState(false);
  const [doc, setDoc] = useState(false);
  const [busy, setBusy] = useState(false);
  const dl = useRef<HTMLButtonElement>(null);
  // The image is the score card alone (the dark card at the top), without these buttons.
  const image = async () => {
    setMenu(false);
    const card = dl.current?.closest<HTMLElement>("[data-result-card]");
    if (!card) return;
    setBusy(true);
    // Out of the layout while the picture is made, or it leaves an empty band where the buttons were.
    const row = card.querySelector<HTMLElement>("[data-no-capture]");
    if (row) row.style.display = "none";
    try {
      await document.fonts?.ready;
      const { toPng } = await loadHtmlToImage();
      const png = await toPng(card, { pixelRatio: 2, cacheBust: true, filter: (n) => !(n instanceof HTMLElement && n.dataset.noCapture !== undefined) });
      const a = Object.assign(document.createElement("a"), { href: png, download: `${pdfName.replace(/[\\/:*?"<>|]+/g, " ").slice(0, 120)}.png` });
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      /* the browser refused; nothing to do */
    } finally {
      if (row) row.style.display = "";
      setBusy(false);
    }
  };
  const share = async () => {
    const url = shareUrl;
    try {
      if (navigator.share) await navigator.share({ text: shareText, url });
      else {
        await navigator.clipboard.writeText(`${shareText}\n${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* dismissed */
    }
  };
  // Phones: one row — the main action takes the room, the others are round icon buttons.
  const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition";
  const ghost = `${btn} size-11 shrink-0 bg-white/10 ring-1 ring-white/25 hover:bg-white/20 sm:w-auto sm:px-4`;
  return (
    <div data-no-capture className="flex w-full items-center gap-2 sm:w-auto print:hidden">
      {retakeHref && (
        <Link href={retakeHref} className={`${btn} min-w-0 flex-1 bg-accent px-4 text-on-accent hover:brightness-105 sm:flex-none`}>
          <RotateCcw className="size-4" /> {labels.retake}
        </Link>
      )}
      <button type="button" onClick={share} aria-label={labels.share} title={labels.share} className={ghost}>
        {copied ? <Check className="size-4" /> : <Share2 className="size-4" />} <span className="sr-only sm:not-sr-only">{copied ? labels.copied : labels.share}</span>
      </button>
      <button ref={dl} type="button" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} aria-label={labels.download} title={labels.download} className={ghost}>
        {busy || doc ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} <span className="sr-only sm:not-sr-only">{labels.download}</span>
      </button>
      <Popover open={menu} onClose={() => setMenu(false)} anchor={dl} width={260} className="p-1.5">
        <div role="menu" className="flex flex-col">
          <MenuBtn icon={<ImageDown className="mt-0.5 size-4 shrink-0" />} label={labels.image} hint={labels.imageHint} onClick={image} />
          <MenuBtn icon={<FileText className="mt-0.5 size-4 shrink-0" />} label={labels.pdf} hint={labels.pdfHint} onClick={() => (setMenu(false), setDoc(true))} />
          <MenuBtn icon={<Printer className="mt-0.5 size-4 shrink-0" />} label={labels.print} onClick={() => (setMenu(false), setDoc(true))} />
        </div>
      </Popover>
      {doc && (
        <PdfDocument filename={pdfName} onDone={() => setDoc(false)}>
          {pdf}
        </PdfDocument>
      )}
      {extra}
    </div>
  );
}

function MenuBtn({ icon, label, hint, onClick }: { icon: ReactNode; label: string; hint?: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="flex items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted">
      {icon}
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}
