"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Pencil, RotateCcw } from "@/components/icons";
import { noLocalFiles } from "@/lib/ict/html-tools";
import { cn } from "@/lib/utils";

import { FigFrame } from "./frame";

/** Tags, attribute values and comments coloured, everything else as typed. */
function Coloured({ code }: { code: string }) {
  const parts = code.split(/(<!--[\s\S]*?-->|<\/?[a-zA-Z!][^>]*>)/);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return p;
        if (p.startsWith("<!--")) return <span key={i} className="italic text-muted-foreground">{p}</span>;
        return (
          <span key={i} className="text-verified">
            {p.split(/("[^"]*")/).map((x, j) => (j % 2 ? <span key={j} className="text-success">{x}</span> : x))}
          </span>
        );
      })}
    </>
  );
}

/**
 * HTML and exactly what a browser draws for it. The page is a sandboxed frame that runs no script
 * (old tags and attributes such as <font>, bgcolor and <marquee> look as they really do), and the
 * learner can change the code in place. Links inside go nowhere.
 */
export function HtmlView({ html, caption, height = 60, wide }: { html: string; caption?: string; /** Least height of the page, px. */ height?: number; /** Always one above the other. */ wide?: boolean }) {
  const [code, setCode] = useState(html);
  const [edit, setEdit] = useState(false);
  const [h, setH] = useState(height);
  const frame = useRef<HTMLIFrameElement>(null);
  const doc = useMemo(
    () =>
      noLocalFiles(`<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"><style>html{color-scheme:light;background:#fff}body{font-family:"Times New Roman","Hind Siliguri","Noto Sans Bengali",serif;font-size:17px;overflow-wrap:break-word}img{max-width:100%}</style></head>${/<body/i.test(code) ? code.replace(/^[\s\S]*?(?=<body)/i, "").replace(/<\/html>\s*$/i, "") : `<body>${code}</body>`}</html>`),
    [code],
  );
  // The frame has no scripts of its own, so the page outside measures how tall it is.
  const fit = () => {
    const d = frame.current?.contentDocument;
    if (d?.body) setH(Math.min(560, Math.max(height, d.documentElement.offsetHeight, d.body.scrollHeight)));
  };
  useEffect(() => {
    const on = () => fit();
    addEventListener("resize", on);
    // The frame may have loaded before React took over.
    fit();
    return () => removeEventListener("resize", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const small = "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition hover:bg-background";
  return (
    <FigFrame caption={caption}>
      <div className={cn("grid gap-3", !wide && "md:grid-cols-2")}>
        <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-muted">
          <div className="flex h-10 items-center justify-between border-b border-border pl-3.5 pr-1">
            <span className="font-mono text-xs font-bold text-muted-foreground">HTML</span>
            <span className="flex">
              {code !== html && (
                <button type="button" onClick={() => setCode(html)} className={small}>
                  <RotateCcw className="size-3.5" /> আগের মতো
                </button>
              )}
              <button type="button" onClick={() => setEdit((e) => !e)} aria-pressed={edit} className={cn(small, edit && "bg-foreground text-background hover:bg-foreground")}>
                <Pencil className="size-3.5" /> {edit ? "হয়েছে" : "বদলে দেখো"}
              </button>
            </span>
          </div>
          {edit ? (
            <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={Math.min(18, code.split("\n").length + 1)} aria-label="HTML কোড" spellCheck={false} autoCapitalize="off" autoCorrect="off" className="block w-full resize-y bg-background p-3.5 font-mono text-[13px] leading-relaxed outline-none" />
          ) : (
            <pre className="nd-scroll-thin max-h-[420px] overflow-auto whitespace-pre-wrap break-words p-3.5 font-mono text-[13px] leading-relaxed">
              <Coloured code={code} />
            </pre>
          )}
        </div>
        <div className="min-w-0 self-start overflow-hidden rounded-2xl border border-border bg-white">
          <div className="flex h-10 items-center gap-1.5 border-b border-border bg-muted px-3.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-danger" />
            <span className="size-2.5 rounded-full bg-warning" />
            <span className="size-2.5 rounded-full bg-success" />
            <span className="ml-2 text-xs font-bold text-muted-foreground">ব্রাউজারে যা দেখাবে</span>
          </div>
          <iframe ref={frame} srcDoc={doc} sandbox="allow-same-origin" loading="lazy" onLoad={fit} title="HTML কোডের ফলাফল" style={{ height: h }} className="block w-full border-0" />
        </div>
      </div>
    </FigFrame>
  );
}
