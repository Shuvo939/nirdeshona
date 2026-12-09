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
  const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition";
  return (
    <div className="flex flex-wrap justify-center gap-2 sm:justify-start print:hidden">
      {retakeHref && (
        <Link href={retakeHref} className={`${btn} bg-accent text-on-accent hover:brightness-105`}>
          <RotateCcw className="size-4" /> {labels.retake}
        </Link>
      )}
      <button type="button" onClick={share} className={`${btn} bg-white/10 ring-1 ring-white/30 hover:bg-white/20`}>
        {copied ? <Check className="size-4" /> : <Share2 className="size-4" />} {copied ? labels.copied : labels.share}
      </button>
      <PdfButton filename={pdfName} label={labels.pdf} className={`${btn} bg-white/10 ring-1 ring-white/30 hover:bg-white/20`}>
        {pdf}
      </PdfButton>
      {extra}
    </div>
  );
}
