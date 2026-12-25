"use client";

import { Download, FileImage, Loader2, Printer } from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { loadHtmlToImage, loadJsPdf } from "@/lib/browser/libs";

const W = 1123;
const H = 794;

/**
 * Shows the fixed-size certificate scaled to the screen, and turns the very same node into a
 * PNG or an A4 PDF in the browser (no server work, Bangla text rendered by the browser itself).
 */
export function CertificateViewer({
  children,
  sheetId,
  fileName,
  labels,
}: {
  children: ReactNode;
  sheetId: string;
  fileName: string;
  labels: { pdf: string; png: string; print: string; working: string; failed: string };
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState<"pdf" | "png" | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function render(kind: "png" | "pdf"): Promise<string> {
    const node = document.getElementById(sheetId)!;
    await document.fonts?.ready;
    const { toJpeg, toPng } = await loadHtmlToImage();
    const opts = { width: W, height: H, pixelRatio: 2, cacheBust: true, style: { transform: "none" } };
    // PDF: JPEG keeps the file around 1 MB instead of ~10 MB, with no visible loss at A4.
    return kind === "pdf" ? toJpeg(node, { ...opts, quality: 0.92 }) : toPng(node, opts);
  }

  async function download(kind: "pdf" | "png") {
    setBusy(kind);
    setError(false);
    try {
      const img = await render(kind);
      if (kind === "png") {
        const a = document.createElement("a");
        a.href = img;
        a.download = `${fileName}.png`;
        a.click();
      } else {
        const { jsPDF } = await loadJsPdf();
        const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
        pdf.addImage(img, "JPEG", 0, 0, 297, 210);
        pdf.save(`${fileName}.pdf`);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  }

  const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:opacity-60";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <button type="button" onClick={() => download("pdf")} disabled={!!busy} className={`${btn} bg-primary text-primary-foreground shadow-soft hover:bg-brand-deep`}>
          {busy === "pdf" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {busy === "pdf" ? labels.working : labels.pdf}
        </button>
        <button type="button" onClick={() => download("png")} disabled={!!busy} className={`${btn} border border-border bg-card `}>
          {busy === "png" ? <Loader2 className="size-4 animate-spin" /> : <FileImage className="size-4" />} {busy === "png" ? labels.working : labels.png}
        </button>
        <button type="button" onClick={() => window.print()} className={`${btn} border border-border bg-card `}>
          <Printer className="size-4" /> {labels.print}
        </button>
      </div>
      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger print:hidden">{labels.failed}</p>}
      <div ref={box} className="w-full print:w-auto">
        <div className="overflow-hidden rounded-2xl shadow-float print:!h-auto print:!w-auto print:rounded-none print:shadow-none" style={{ width: W * scale, height: H * scale }}>
          <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left" }} className="print:!transform-none">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
