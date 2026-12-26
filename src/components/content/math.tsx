"use client";

import { useEffect, useState } from "react";

import { loadKatex } from "@/lib/browser/libs";
import { plainTex } from "@/lib/content/plain-tex";

/*
 * Maths in questions: `$x^2$` inline, `$$\frac{a}{b}$$` on its own line. The server sends the TeX; KaTeX (and its
 * stylesheet) loads in the browser only on pages that have a formula, so the Worker and other pages stay light.
 * Until it loads the formula reads as plain text (2×16², not 2 \times 16^{2}) — also what search engines see.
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
        if (live) setHtml(k.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" }));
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
  if (html === null) return <Tag className={display ? "my-3 overflow-x-auto text-center" : undefined}>{plainTex(tex)}</Tag>;
  return <Tag className={display ? "my-3 overflow-x-auto" : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}

const MATH_RE = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g;

/** Plain text (an MCQ option, a table cell) with `$…$` formulas typeset. */
/** A short plain text with $maths$ and `code` (answers' explanations): no other Markdown. */
export function InlineText({ text }: { text: string }) {
  if (!text.includes("`")) return <MathText text={text} />;
  return <>{text.split(/`([^`\n]+)`/).map((s, i) => (i % 2 ? <code key={i} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.92em]">{s}</code> : <MathText key={i} text={s} />))}</>;
}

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
