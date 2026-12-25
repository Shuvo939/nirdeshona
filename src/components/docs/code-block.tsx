"use client";

import { Check, Copy } from "@/components/icons";
import { useState } from "react";

/** A fenced code block with its language and a copy button. */
export function CodeBlock({
  code,
  lang,
  labels,
}: {
  code: string;
  lang: string | null;
  labels: { copy: string; copied: string };
}) {
  const [done, setDone] = useState(false);
  return (
    <div className="not-prose group my-5 overflow-hidden rounded-2xl bg-[#0a0a0a] text-[#f5f5f5] shadow-soft">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-1.5 text-xs text-white/60">
        <span className="font-mono">{lang ?? "text"}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => {
              setDone(true);
              setTimeout(() => setDone(false), 1600);
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white"
        >
          {done ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}{" "}
          {done ? labels.copied : labels.copy}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 text-[13.5px] leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
