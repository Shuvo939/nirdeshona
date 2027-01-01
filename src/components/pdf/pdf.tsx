"use client";

import { FileDown, Loader2 } from "@/components/icons";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/*
 * PDF presets. The "PDF" button renders a ready-made A4 document (result, article …) into
 * #nd-print-root and opens the browser's print sheet with only that document in it, so "Save as PDF"
 * stores exactly the preset — never the whole page with menus. The browser lays out the text itself, so
 * Bangla conjuncts come out right and the text stays selectable. document.title becomes the file name.
 * Styles: .pdf-* in globals.css.
 */
/** `labelClass`: e.g. "sr-only sm:not-sr-only" for an icon-only button on phones. */
export function PdfButton({ filename, label, className, labelClass, children }: { filename: string; label: string; className?: string; labelClass?: string; children: ReactNode }) {
  const [active, setActive] = useState(false);
  // The same function at every render: a page with a clock renders each second, and a new one would print again.
  const done = useCallback(() => setActive(false), []);
  return (
    <>
      <button type="button" onClick={() => setActive(true)} disabled={active} className={className} aria-label={labelClass ? label : undefined} title={labelClass ? label : undefined}>
        {active ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} {labelClass ? <span className={labelClass}>{label}</span> : label}
      </button>
      {active && (
        <PdfDocument filename={filename} onDone={done}>
          {children}
        </PdfDocument>
      )}
    </>
  );
}

export function PdfDocument({ filename, onDone, children }: { filename: string; onDone: () => void; children: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const el = document.createElement("div");
    el.id = "nd-print-root";
    document.body.appendChild(el);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRoot(el);
    return () => el.remove();
  }, []);

  useEffect(() => {
    if (!root) return;
    const html = document.documentElement;
    const oldTitle = document.title;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      html.classList.remove("nd-printing");
      document.title = oldTitle;
      onDone();
    };
    html.classList.add("nd-printing");
    document.title = filename.replace(/[\\/:*?"<>|]+/g, " ").slice(0, 120);
    window.addEventListener("afterprint", finish, { once: true });
    // Wait for fonts and images inside the document, then open the print sheet.
    const imgs = [...root.querySelectorAll("img")].map((i) => (i.complete ? null : new Promise((r) => ((i.onload = r), (i.onerror = r)))));
    Promise.race([Promise.all([document.fonts?.ready, ...imgs]), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      requestAnimationFrame(() => {
        window.print();
        // Some mobile browsers return from print() before the sheet closes and never fire afterprint.
        setTimeout(finish, 1500);
      });
    });
    return () => window.removeEventListener("afterprint", finish);
  }, [root, filename, onDone]);

  return root ? createPortal(<div className="pdf-doc">{children}</div>, root) : null;
}

/** Header and footer every preset shares. */
export function PdfShell({ kind, footer, children }: { kind: string; footer: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="pdf-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.png" alt="নির্দেশনা" className="pdf-logo" />
        <div className="pdf-kind">{kind}</div>
      </header>
      <main>{children}</main>
      <footer className="pdf-foot">{footer}</footer>
    </>
  );
}
