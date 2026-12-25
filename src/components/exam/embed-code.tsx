"use client";

import { Check, Code2, Copy } from "@/components/icons";
import { useState } from "react";

/** Copyable embed snippets for a quiz: an iframe for other sites and the article line. */
export function EmbedCode({ iframe, line, labels: L }: { iframe: string; line: string; labels: { embedTitle: string; embedText: string; iframe: string; line: string; copy: string; copied: string } }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    await navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
  };
  const row = (key: string, label: string, text: string) => (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex items-start gap-2">
        <code className="nd-scroll-thin block min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-xl bg-muted px-3 py-2.5 font-mono text-xs">{text}</code>
        <button type="button" onClick={() => copy(key, text)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold" aria-label={`${L.copy}: ${label}`}>
          {copied === key ? <Check className="size-4 text-success" /> : <Copy className="size-4" />} <span className="max-sm:sr-only">{copied === key ? L.copied : L.copy}</span>
        </button>
      </div>
    </div>
  );
  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <h2 className="flex items-center gap-2 text-xl text-brand-deep">
        <Code2 className="size-5" /> {L.embedTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{L.embedText}</p>
      <div className="mt-4 flex flex-col gap-3">
        {row("iframe", L.iframe, iframe)}
        {row("line", L.line, line)}
      </div>
    </section>
  );
}
