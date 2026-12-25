"use client";

import { Check, Copy, Download, Expand, Lightbulb, Loader2, MessageCircleQuestion, Play, RotateCcw, Save, Shrink, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { CodeEditor } from "./code-editor";
import { noteActivity, pythonLoaded, runC, runPython, stopRun, type RunResult } from "./runner";
import { askTutor } from "./tutor-panel";

export type RunnerLang = "c" | "python";

export const iconBtn = "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-40";

/** One runnable program: editor, stdin, Run, output — used in lessons, the C/Python labs and the playground. */
export function CodeRunner({
  locale,
  L,
  lang,
  initial,
  initialInput = "",
  caption,
  lesson,
  minHeight = 180,
  storageKey,
  onCode,
  onResult,
  saveable = true,
}: {
  locale: Locale;
  L: IctLabels;
  lang: RunnerLang;
  initial: string;
  initialInput?: string;
  caption?: string;
  lesson?: string;
  minHeight?: number;
  /** Keep the student's version on this device between visits. */
  storageKey?: string;
  onCode?: (code: string) => void;
  onResult?: (r: RunResult) => void;
  saveable?: boolean;
}) {
  const [code, setCode] = useState(initial);
  const [input, setInput] = useState(initialInput);
  const [out, setOut] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingPy, setLoadingPy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState<"idle" | "saving" | "error">("idle");
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);

  // The student's own version from last time, if any.
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) queueMicrotask(() => (setCode(saved), onCode?.(saved)));
    } catch {}
    // onCode is the parent's setter; reading it once is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  const update = (v: string) => {
    setCode(v);
    onCode?.(v);
    if (storageKey)
      try {
        if (v === initial) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, v);
      } catch {}
  };

  const run = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setOut("");
    setResult(null);
    if (lang === "python" && !pythonLoaded()) setLoadingPy(true);
    let live = "";
    const r = await (lang === "c" ? runC : runPython)(code, input, (s) => {
      live += s;
      setLoadingPy(false);
      setOut(live);
    });
    setLoadingPy(false);
    setOut(r.out || live);
    if ((r as { stopped?: boolean }).stopped) r.error = L.stop;
    setResult(r);
    setBusy(false);
    onResult?.(r);
    noteActivity("run");
  }, [busy, code, input, lang, onResult]);

  const stop = () => stopRun(lang);

  const reset = async () => {
    if (code !== initial && !(await confirm({ title: L.resetConfirm, text: L.resetText, mode: "forever", confirmLabel: L.reset, icon: <RotateCcw /> }))) return;
    update(initial);
    setInput(initialInput);
    setOut("");
    setResult(null);
  };

  const copy = () =>
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    a.download = lang === "c" ? "main.c" : "main.py";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const save = async () => {
    setSaving("saving");
    const res = await fetch("/api/ict/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: caption?.slice(0, 60) || (lang === "c" ? "C প্রোগ্রাম" : "Python প্রোগ্রাম"), kind: lang, files: [{ name: lang === "c" ? "main.c" : "main.py", code }, ...(input ? [{ name: "input.txt", code: input }] : [])] }),
    }).catch(() => null);
    const j = res?.ok ? ((await res.json()) as { id: string }) : null;
    if (!j) return setSaving("error");
    setSaving("idle");
    router.push(`/${locale}/ict/code/${j.id}`);
  };

  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [full]);

  const status = result ? (result.timedOut ? "timeout" : result.ok ? "ok" : "error") : null;

  return (
    <div ref={box} className={cn("not-prose flex flex-col gap-2", full && "fixed inset-0 z-[70] overflow-y-auto bg-background p-3 sm:p-5")}>
      {dialog}
      <div className="flex flex-wrap items-center gap-1">
        {caption && <p className="mr-auto min-w-0 flex-1 basis-full pb-1 text-sm font-semibold text-foreground/80 sm:basis-auto sm:pb-0">{caption}</p>}
        <button type="button" onClick={busy ? stop : run} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-primary-foreground", busy ? "bg-danger" : "bg-primary")} title="Ctrl + Enter">
          {busy ? <Square className="size-3.5" /> : <Play className="size-4" />} {busy ? L.stop : L.run}
        </button>
        <button type="button" onClick={reset} className={iconBtn} aria-label={L.reset} title={L.reset}>
          <RotateCcw className="size-4" />
        </button>
        <button type="button" onClick={copy} className={iconBtn} aria-label={L.copy} title={L.copy}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
        <button type="button" onClick={download} className={cn(iconBtn, "max-sm:hidden")} aria-label={L.download} title={L.download}>
          <Download className="size-4" />
        </button>
        <button type="button" onClick={() => setFull((f) => !f)} className={iconBtn} aria-label={full ? L.exitFullscreen : L.fullscreen} title={full ? L.exitFullscreen : L.fullscreen}>
          {full ? <Shrink className="size-4" /> : <Expand className="size-4" />}
        </button>
        {saveable && user && (
          <button type="button" onClick={save} disabled={saving === "saving"} className={cn(iconBtn, "max-sm:px-2")} aria-label={L.saveProject} title={L.saveProject}>
            {saving === "saving" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} <span className="max-md:hidden">{saving === "error" ? L.saveFailed : L.saveProject}</span>
          </button>
        )}
      </div>
      <div className={cn("grid gap-2", full && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
        <CodeEditor value={code} onChange={update} lang={lang} label={caption ?? L.code} minHeight={full ? 360 : minHeight} onRun={run} />
        <div className="flex min-w-0 flex-col gap-2">
          <label className="block">
            <span className="mb-1 block px-1 text-xs font-semibold text-muted-foreground">{L.input}</span>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} spellCheck={false} placeholder={L.inputPh} className="w-full resize-y rounded-2xl border border-border bg-card px-3 py-2 font-mono text-sm outline-none focus:border-foreground/30" />
          </label>
          <div className="min-w-0 rounded-2xl bg-[#0f1115] text-[#e6e6e6]" aria-live="polite">
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-xs">
              <span className="font-semibold text-white/70">{L.output}</span>
              {busy && (
                <span className="inline-flex items-center gap-1 text-white/70">
                  <Loader2 className="size-3 animate-spin" /> {loadingPy ? L.loadingPython : L.running}
                </span>
              )}
              {status && (
                <span className={cn("rounded-full px-2 py-0.5 font-semibold", status === "ok" ? "bg-emerald-500/15 text-emerald-300" : status === "timeout" ? "bg-amber-500/15 text-amber-300" : "bg-rose-500/15 text-rose-300")}>
                  {status === "ok" ? L.ok : status === "timeout" ? L.timeout : L.error}
                </span>
              )}
              {result && !result.timedOut && <span className="ml-auto text-white/40">{L.ms.replace("{n}", String(Math.round(result.ms)))}</span>}
            </div>
            <pre className="nd-scroll-thin max-h-72 min-h-16 overflow-auto whitespace-pre-wrap break-words px-3 py-2 font-mono text-[13px] leading-relaxed">
              {out || (!result && !busy ? <span className="text-white/40">{L.outputEmpty}</span> : null)}
              {result?.error && <span className="mt-1 block text-rose-300">{result.error}</span>}
            </pre>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {result && !result.ok && (
              <button type="button" onClick={() => askTutor({ mode: "mistake", code, lang, output: `${out}\n${result.error ?? ""}`, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1.5 text-xs font-semibold text-foreground">
                <Lightbulb className="size-3.5" /> {L.askMistake}
              </button>
            )}
            <button type="button" onClick={() => askTutor({ mode: "code", code, lang, output: out, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
              <MessageCircleQuestion className="size-3.5" /> {L.askExplain}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
