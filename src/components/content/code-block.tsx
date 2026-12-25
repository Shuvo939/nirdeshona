"use client";

import { Check, Copy, Play } from "@/components/icons";
import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

import { ictBn, ictEn } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";

// The runner (CodeMirror and the worker glue) loads only when a reader asks to run a block.
const CodeRunner = dynamic(() => import("@/components/ict/code-runner").then((m) => m.CodeRunner), { ssr: false });

const NAMES: Record<string, string> = { c: "C", cpp: "C++", python: "Python", py: "Python", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", html: "HTML", css: "CSS", sql: "SQL", bash: "Shell", sh: "Shell", json: "JSON" };
/** Languages a reader can run in the browser. */
export const RUNNABLE = { c: "c", python: "python", py: "python" } as const;

const pageLocale = (): Locale => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "bn");
const useLocale = () => useSyncExternalStore(() => () => {}, pageLocale, () => "bn" as Locale);

/**
 * A fenced code block in any article, document, course or question. It gets a header with the
 * language and Copy; a ```c run or ```python run block (or `c-run`) also gets Run, which swaps the
 * block for the full code runner in place. Code runs only in the reader's browser.
 */
export function CodeBlock({ lang, code, run }: { lang?: string; code: string; run?: boolean }) {
  const locale = useLocale();
  const L = locale === "en" ? ictEn : ictBn;
  const [copied, setCopied] = useState(false);
  const [live, setLive] = useState(false);
  const runLang = run && lang ? RUNNABLE[lang as keyof typeof RUNNABLE] : undefined;

  if (live && runLang) return <CodeRunner locale={locale} L={L} lang={runLang} initial={code} minHeight={Math.min(360, 40 + code.split("\n").length * 21)} saveable={false} tutor={false} />;

  const copy = () =>
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });

  return (
    <div className="nd-code not-prose my-5 overflow-hidden rounded-2xl border border-border bg-ide shadow-soft">
      <div className="flex items-center gap-1 border-b border-white/10 bg-ide-bar py-1 pl-3 pr-1">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-white/55">{(lang && NAMES[lang]) ?? lang ?? "code"}</span>
        <span className="flex-1" />
        <button type="button" onClick={copy} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-white/70 transition hover:bg-white/10 hover:text-white" aria-label={L.copy}>
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />} {L.copy}
        </button>
        {runLang && (
          <button type="button" onClick={() => setLive(true)} className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-500 active:scale-95">
            <Play className="size-3.5 fill-current" /> {L.run}
          </button>
        )}
      </div>
      <pre className="nd-scroll-thin m-0 overflow-x-auto bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-ide-text">
        <code>{code}</code>
      </pre>
    </div>
  );
}
