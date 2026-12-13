"use client";

import { useEffect, useState } from "react";

import { loadKatex } from "@/lib/browser/libs";

/*
 * Maths in questions: `$x^2$` inline, `$$\frac{a}{b}$$` on its own line. The server sends the TeX; KaTeX (and its
 * stylesheet) loads in the browser only on pages that have a formula, so the Worker and other pages stay light.
 * Until it loads — or if the TeX is invalid — the TeX itself is shown.
 */

type Katex = Awaited<ReturnType<typeof loadKatex>>;
let katexPromise: Promise<Katex> | null = null;
const getKatex = () => (katexPromise ??= loadKatex());

function useKatexHtml(tex: string, display: boolean): string | null {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getKatex()
      .then((k) => {
        if (live) setHtml(k.renderToString(tex, { displayMode: display, throwOnError: false, output: "htmlAndMathml" }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [tex, display]);
  return html;
}

export function MathTex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useKatexHtml(tex, display);
  const Tag = display ? "div" : "span";
  if (html === null) return <Tag className={display ? "my-3 overflow-x-auto font-mono text-sm" : "font-mono text-[0.92em]"}>{tex}</Tag>;
  return <Tag className={display ? "my-3 overflow-x-auto" : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}

const MATH_RE = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g;

/** Plain text (an MCQ option, a table cell) with `$…$` formulas typeset. */
export function MathText({ text }: { text: string }) {
  if (!text.includes("$")) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(MATH_RE)) {
    if (m.index! > last) parts.push(text.slice(last, m.index));
    parts.push(<MathTex key={m.index} tex={(m[1] ?? m[2]).trim()} display={!!m[1]} />);
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
