"use client";

import { Download, LoaderCircle } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { loadHtmlToImage, loadJsPdf } from "@/lib/browser/libs";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { PAGE_H, PAGE_W, paginate, type SheetColumn, type SheetPage } from "@/lib/exam/result-sheet";
import { cn } from "@/lib/utils";

export type ResultPdfLabels = { download: string; busy: string; failed: string; page: string };

/**
 * A button that turns a table into an A4 PDF in the browser: each page is drawn as HTML off
 * screen, captured as an image and added to the PDF (Bangla shapes correctly this way).
 */
export function ResultPdfButton({
  title,
  lines,
  columns,
  rows,
  footer,
  fileName,
  labels,
  locale,
  className,
}: {
  title: string;
  lines: string[];
  columns: SheetColumn[];
  rows: string[][];
  footer: string;
  fileName: string;
  labels: ResultPdfLabels;
  locale: Locale;
  className?: string;
}) {
  const [pages, setPages] = useState<SheetPage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pages) return;
    let live = true;
    (async () => {
      try {
        await document.fonts?.ready;
        const [{ toJpeg }, { jsPDF }] = await Promise.all([loadHtmlToImage(), loadJsPdf()]);
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
        const nodes = [...(box.current?.querySelectorAll<HTMLElement>("[data-sheet-page]") ?? [])];
        for (const [i, node] of nodes.entries()) {
          const img = await toJpeg(node, { width: PAGE_W, height: PAGE_H, pixelRatio: 2, quality: 0.9, backgroundColor: "#ffffff" });
          if (i > 0) pdf.addPage();
          pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "FAST");
        }
        if (live) pdf.save(`${fileName}.pdf`);
      } catch {
        if (live) setFailed(true);
      } finally {
        if (live) setPages(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [pages, fileName]);

  const busy = pages !== null;
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setFailed(false);
          setPages(paginate(rows));
        }}
        className={cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-soft transition hover:shadow-hover disabled:opacity-60", className)}
      >
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
        {busy ? labels.busy : labels.download}
      </button>
      {failed && (
        <span role="alert" className="text-sm text-danger">
          {labels.failed}
        </span>
      )}
      {pages && (
        <div ref={box} aria-hidden className="pointer-events-none fixed top-0 -left-[10000px]">
          {pages.map((p) => (
            <Sheet key={p.index} page={p} title={title} lines={lines} columns={columns} footer={footer} pageLabel={labels.page} locale={locale} />
          ))}
        </div>
      )}
    </>
  );
}

function Sheet({ page, title, lines, columns, footer, pageLabel, locale }: { page: SheetPage; title: string; lines: string[]; columns: SheetColumn[]; footer: string; pageLabel: string; locale: Locale }) {
  const total = columns.reduce((s, c) => s + c.width, 0);
  return (
    <div data-sheet-page style={{ width: PAGE_W, height: PAGE_H }} className="flex flex-col bg-white px-14 py-12 text-[13px] leading-snug text-black">
      <div className="flex items-baseline justify-between border-b-2 border-black pb-2">
        <span className="font-display text-xl font-bold">নির্দেশনা · Nirdeshona</span>
        <span className="text-neutral-500">nirdeshona.com</span>
      </div>
      {page.first ? (
        <div className="mt-5 mb-4">
          <h1 className="font-display text-[22px] font-bold leading-tight">{title}</h1>
          {lines.map((l) => (
            <p key={l} className="mt-1 text-neutral-600">
              {l}
            </p>
          ))}
        </div>
      ) : (
        <p className="mt-4 mb-3 font-semibold">{title}</p>
      )}
      <table className="w-full table-fixed border-collapse">
        <colgroup>
          {columns.map((c) => (
            <col key={c.label} style={{ width: `${(c.width / total) * 100}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-black">
            {columns.map((c) => (
              <th key={c.label} className={cn("h-8 px-2 font-semibold", c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {page.rows.map((r, i) => (
            <tr key={i} className={cn("border-b border-neutral-200", i % 2 === 1 && "bg-neutral-50")}>
              {r.map((cell, j) => (
                <td key={j} className={cn("h-8 truncate px-2", columns[j]?.align === "right" ? "text-right tabular-nums" : columns[j]?.align === "center" ? "text-center" : "text-left")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-auto flex items-end justify-between gap-6 border-t border-neutral-300 pt-2 text-[11px] text-neutral-500">
        <span>{footer}</span>
        <span className="shrink-0">{pageLabel.replace("{i}", formatNumber(page.index + 1, locale)).replace("{n}", formatNumber(page.total, locale))}</span>
      </div>
    </div>
  );
}
