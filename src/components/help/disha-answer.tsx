"use client";

import { isValidElement, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { Check, ChevronDown, Copy, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import { answerParts } from "@/lib/help/answer-parts";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { mathMd } from "@/lib/ict/tex";
import { cn } from "@/lib/utils";

import { DishaFace } from "./disha-face";

/** What Disha says: over the whole width, no box. A long new answer opens part by part (`inParts`). */
export function AgentBubble({ text, locale, inParts, failed, onRetry, retry, head, children }: { /** Small, above the answer. */ head?: ReactNode; text: string; locale: Locale; inParts?: boolean; failed?: boolean; onRetry?: () => void; retry?: string; children?: ReactNode }) {
  const T = dishaText(locale);
  const parts = inParts ? answerParts(text) : [text];
  const [open, setOpen] = useState(1);
  return (
    <li className="flex items-start gap-3.5">
      {/* In a chat window or on a phone the width goes to the answer. */}
      <DishaFace className="hidden size-8 @2xl:grid" dot={false} />
      <div className="min-w-0 flex-1">
        {head}
        <div className={cn("text-[15.5px] leading-[1.75]", failed && "rounded-2xl bg-danger-soft px-4 py-3 text-[15px] leading-relaxed text-danger", inParts && "animate-menu-in")}>
          {parts.slice(0, open).map((p, i) => (
            <div key={i} className={cn(i > 0 && "animate-menu-in mt-3")}>
              <AnswerText text={p} copy={T.copyCode} copied={T.after.copied} />
            </div>
          ))}
          {open < parts.length && (
            <button type="button" onClick={() => setOpen(open + 1)} className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted">
              {T.part.replace("{a}", formatNumber(open + 1, locale)).replace("{b}", formatNumber(parts.length, locale))} <ChevronDown className="size-4" />
            </button>
          )}
          {onRetry && (
            <button type="button" onClick={onRetry} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-2">
              <RotateCcw className="size-3.5" /> {retry}
            </button>
          )}
        </div>
        {children}
      </div>
    </li>
  );
}

function AnswerText({ text, copy, copied }: { text: string; copy: string; copied: string }) {
  return (
    <div className="chat-md break-words [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1 [&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-[0.9em] [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3.5 [&_blockquote]:text-muted-foreground [&_h1]:mb-1.5 [&_h1]:mt-5 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mb-1.5 [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_hr]:my-4 [&_hr]:border-border [&>:first-child]:mt-0">
      <ReactMarkdown
        remarkPlugins={MD_MATH}
        components={{
          ...MATH_PARTS,
          img: () => null,
          a: ({ href, children: c }) =>
            href?.startsWith("/") ? (
              <Link href={href} className="font-semibold underline underline-offset-2">
                {c}
              </Link>
            ) : (
              <a href={href} target="_blank" rel="noreferrer noopener" className="font-semibold underline underline-offset-2">
                {c}
              </a>
            ),
          ul: ({ children: c }) => <ul className="my-2.5 list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{c}</ul>,
          ol: ({ children: c, start }) => (
            <ol start={start} className={cn("my-2.5 space-y-1.5 pl-6 marker:font-semibold", /[\u0980-\u09ff]/.test(text) ? "[list-style-type:bengali]" : "list-decimal")}>
              {c}
            </ol>
          ),
          p: ({ children: c }) => <p className="my-2.5 first:mt-0 last:mb-0">{c}</p>,
          // A table scrolls by itself where it doesn't fit; the page never does.
          table: ({ children: c }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-border">
              <table className="w-full border-collapse text-[14.5px] leading-snug [&_td]:border-t [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:bg-muted [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold">{c}</table>
            </div>
          ),
          pre: ({ children: c }) => {
            const cls = isValidElement<{ className?: string }>(c) ? (c.props.className ?? "") : "";
            // A formula on its own line is not code.
            if (cls.includes("math-display")) return <>{c}</>;
            return (
              <CodeBox copy={copy} copied={copied} name={/language-([\w+#-]+)/.exec(cls)?.[1]}>
                {c}
              </CodeBox>
            );
          },
        }}
      >
        {mathMd(tidyTex(text))}
      </ReactMarkdown>
    </div>
  );
}

function CodeBox({ children, copy, copied, name }: { children: ReactNode; copy: string; copied: string; /** The language, as the answer names it. */ name?: string }) {
  const box = useRef<HTMLPreElement>(null);
  const [done, setDone] = useState(false);
  return (
    <div className="my-3 overflow-hidden rounded-xl bg-[#0f1115] text-[#e6e6e6]">
      <div className="flex items-center justify-between border-b border-white/10 pl-3.5">
        <span className="text-xs font-medium text-white/60">{name}</span>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard
              .writeText(box.current?.innerText ?? "")
              .then(() => {
                setDone(true);
                setTimeout(() => setDone(false), 1600);
              })
              .catch(() => {})
          }
          className="inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-white/75 hover:text-white"
        >
          {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {done ? copied : copy}
        </button>
      </div>
      <pre ref={box} className="overflow-x-auto p-3 text-[13px] leading-relaxed">
        {children}
      </pre>
    </div>
  );
}
