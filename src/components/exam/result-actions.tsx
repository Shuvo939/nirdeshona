"use client";

import { Check, RotateCcw, Share2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { PdfButton } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";

export function ResultActions({
  shareText,
  retakeHref,
  labels,
  pdf,
  pdfName,
  extra,
}: {
  shareText: string;
  retakeHref: string | null;
  labels: { share: string; pdf: string; retake: string; copied: string };
  /** The result PDF preset (components/pdf/result-pdf). */
  pdf: ReactNode;
  pdfName: string;
  /** More buttons at the end (e.g. the owner's delete). */
  extra?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href.split("#")[0];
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
    <div className="flex w-full items-center gap-2 sm:w-auto print:hidden">
      {retakeHref && (
        <Link href={retakeHref} className={`${btn} min-w-0 flex-1 bg-accent px-4 text-on-accent hover:brightness-105 sm:flex-none`}>
          <RotateCcw className="size-4" /> {labels.retake}
        </Link>
      )}
      <button type="button" onClick={share} aria-label={labels.share} title={labels.share} className={ghost}>
        {copied ? <Check className="size-4" /> : <Share2 className="size-4" />} <span className="sr-only sm:not-sr-only">{copied ? labels.copied : labels.share}</span>
      </button>
      <PdfButton filename={pdfName} label={labels.pdf} labelClass="sr-only sm:not-sr-only" className={ghost}>
        {pdf}
      </PdfButton>
      {extra}
    </div>
  );
}
