"use client";

import { useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";

import { addMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { MATH_PARTS, MD_MATH, tidyTex } from "@/components/content/md-math";
import { Check, ChevronDown, Copy, Repeat, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import { answerParts } from "@/lib/help/answer-parts";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { mathMd } from "@/lib/ict/tex";
import { cn } from "@/lib/utils";

import { DishaFace } from "./disha-face";

/** One of Disha's bubbles. A long new answer opens part by part (`inParts`). */
export function AgentBubble({ text, locale, inParts, failed, onRetry, retry, head, children }: { /** Small, above the answer. */ head?: ReactNode; text: string; locale: Locale; inParts?: boolean; failed?: boolean; onRetry?: () => void; retry?: string; children?: ReactNode }) {
  const T = dishaText(locale);
  const parts = inParts ? answerParts(text) : [text];
  const [open, setOpen] = useState(1);
  return (
    <li className="flex items-end gap-2">
      {/* In a chat window or on a phone the width goes to the answer. */}
      <DishaFace className="hidden size-8 @xl:grid" dot={false} />
      <div className="min-w-0 max-w-[92%]">
        {head}
        <div className={cn("rounded-3xl rounded-bl-lg px-4 py-2.5 text-[15px] leading-relaxed", failed ? "bg-danger-soft text-danger" : "bg-muted")}>
          {parts.slice(0, open).map((p, i) => (
            <div key={i} className={cn(i > 0 && "animate-menu-in mt-3 border-t border-foreground/10 pt-3")}>
              <AnswerText text={p} copy={T.copyCode} copied={T.after.copied} />
            </div>
          ))}
          {open < parts.length && (
            <button type="button" onClick={() => setOpen(open + 1)} className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold transition hover:bg-background/70">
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
    <div className="chat-md break-words [&_table]:my-2 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1">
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
          ul: ({ children: c }) => <ul className="my-1.5 list-disc space-y-1 pl-5">{c}</ul>,
          ol: ({ children: c, start }) => (
            <ol start={start} className="my-1.5 list-decimal space-y-1 pl-5">
              {c}
            </ol>
          ),
          p: ({ children: c }) => <p className="my-1.5 first:mt-0 last:mb-0">{c}</p>,
          pre: ({ children: c }) => (
            <CodeBox copy={copy} copied={copied}>
              {c}
            </CodeBox>
          ),
        }}
      >
        {mathMd(tidyTex(text))}
      </ReactMarkdown>
    </div>
  );
}

function CodeBox({ children, copy, copied }: { children: ReactNode; copy: string; copied: string }) {
  const box = useRef<HTMLPreElement>(null);
  const [done, setDone] = useState(false);
  return (
    <div className="my-2 overflow-hidden rounded-xl bg-[#0f1115] text-[#e6e6e6]">
      <div className="flex justify-end border-b border-white/10">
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

/** Copy, and into revision: under every real answer, no AI and no credits. */
export function AnswerKeep({ locale, question, answer, signedIn }: { locale: Locale; question: string; answer: string; signedIn: boolean }) {
  const T = dishaText(locale).after;
  const [copied, setCopied] = useState(false);
  const [card, setCard] = useState<"idle" | "busy" | "done">("idle");
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground";
  return (
    <>
      <button
        type="button"
        onClick={() =>
          void navigator.clipboard
            .writeText(answer)
            .then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            })
            .catch(() => toast(T.failed))
        }
        className={btn}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? T.copied : T.copy}
      </button>
      {signedIn && question.trim() && (
        <button
          type="button"
          disabled={card !== "idle"}
          onClick={async () => {
            setCard("busy");
            const n = await addMyCards([{ front: question.slice(0, 1500), back: answer.slice(0, 3000) }], "disha").catch(() => 0);
            if (!n) toast(T.failed);
            setCard(n ? "done" : "idle");
          }}
          className={cn(btn, card === "done" && "text-success hover:bg-transparent hover:text-success")}
        >
          {card === "done" ? <Check className="size-4" /> : <Repeat className="size-4" />} {card === "done" ? T.revised : T.revise}
        </button>
      )}
    </>
  );
}
