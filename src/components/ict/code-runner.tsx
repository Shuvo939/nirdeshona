"use client";

import { Check, Copy, Download, Expand, FolderOpen, Keyboard, Lightbulb, ListChecks, Loader2, MessageCircleQuestion, Minus, Play, Plus, RotateCcw, Save, Settings2, Shrink, Square } from "@/components/icons";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openSathi } from "@/components/help/open-sathi";
import { useConfirm } from "@/components/ui/confirm";
import { lockScroll } from "@/lib/browser/scroll-lock";
import { saveFile } from "@/lib/browser/zip";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { CodeEditor } from "./code-editor";
import { DEFAULT_PREFS, readPrefs, writePrefs, type EditorPrefs } from "./editor-prefs";
import { ProgramPanel } from "./program-panel";
import type { RunResult } from "./runner";
import { useProgram } from "./use-program";

const TraceLab = dynamic(() => import("./labs/trace-lab").then((m) => m.TraceLab), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-3xl bg-card" /> });

export type RunnerLang = "c" | "python";

export const iconBtn = "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-40";

/**
 * One runnable program, IDE style: a file tab and toolbar, the editor (size, wrapping and dark look
 * are the learner's, remembered on this device), a status bar with the cursor, and an output panel
 * with output, input (one or many), the values in the code to turn live, and the last runs; a C program
 * can be walked through line by line. Used in lessons, labs, the playground and any article.
 * The code runs in a Web Worker in the browser, never on the server.
 */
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
  onInput,
  onResult,
  saveable = true,
  tutor = true,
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
  onInput?: (input: string) => void;
  onResult?: (r: RunResult) => void;
  saveable?: boolean;
  /** The AI tutor's help buttons (only where the tutor panel is on the page). */
  tutor?: boolean;
}) {
  const I = L.ide;
  const [code, setCode] = useState(initial);
  const [input, setInputOnly] = useState(initialInput);
  const setInput = (v: string) => {
    setInputOnly(v);
    onInput?.(v);
  };
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState<"idle" | "saving" | "error">("idle");
  const [prefs, setPrefs] = useState<EditorPrefs>(DEFAULT_PREFS);
  const [menu, setMenu] = useState<null | "settings" | "keys">(null);
  const [pos, setPos] = useState({ line: 1, col: 1, lines: initial.split("\n").length, selected: 0 });
  const [trace, setTrace] = useState<{ code: string; input: string } | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const fileName = lang === "c" ? "main.c" : "main.py";

  useEffect(() => {
    queueMicrotask(() => setPrefs(readPrefs()));
  }, []);
  const setPref = (p: Partial<EditorPrefs>) => setPrefs((x) => writePrefs({ ...x, ...p }));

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

  const P = useProgram({ lang, L, code, setCode: update, input, setInput, onResult });
  const { busy, result, run, out, status } = P;

  const reset = async () => {
    if (code !== initial && !(await confirm({ title: L.resetConfirm, text: L.resetText, mode: "forever", confirmLabel: L.reset, icon: <RotateCcw /> }))) return;
    update(initial);
    setInput(initialInput);
    P.clear();
  };

  const copy = () =>
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  const download = () => saveFile(code, fileName, "text/plain");
  const openFile = async (f: File | undefined) => {
    if (!f || f.size > 64_000) return;
    update(await f.text());
  };

  const save = async () => {
    setSaving("saving");
    const res = await fetch("/api/ict/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: caption?.slice(0, 60) || (lang === "c" ? "C প্রোগ্রাম" : "Python প্রোগ্রাম"), kind: lang, files: [{ name: fileName, code }, ...(input ? [{ name: "input.txt", code: input }] : [])] }),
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
    const free = lockScroll();
    return () => {
      document.removeEventListener("keydown", k);
      free();
    };
  }, [full]);

  const bar = "grid size-8 shrink-0 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40";

  return (
    <div ref={box} data-code-runner={lang} className={cn("not-prose flex flex-col gap-2", full && "fixed inset-0 z-[70] overflow-y-auto bg-background p-2 sm:p-4")}>
      {dialog}
      {caption && <p className="px-1 text-sm font-semibold text-foreground/80">{caption}</p>}
      <div className="overflow-hidden rounded-2xl border border-border bg-ide shadow-soft">
        {/* Toolbar: the file tab, Run, and the tools. */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-ide-bar px-1.5 py-1.5">
          <span className="flex min-w-0 items-center gap-2 rounded-lg bg-ide px-2.5 py-1.5 font-mono text-xs text-white/85">
            <span className={cn("size-2 shrink-0 rounded-full", busy ? "animate-pulse bg-amber-400" : status === "ok" ? "bg-emerald-400" : status ? "bg-rose-400" : "bg-white/30")} />
            <span className="truncate">{fileName}</span>
            <span className="rounded bg-white/10 px-1 text-[10px] uppercase text-white/60">{lang === "c" ? "C" : "PY"}</span>
          </span>
          <span className="flex-1" />
          <button type="button" onClick={reset} className={bar} aria-label={L.reset} title={L.reset}>
            <RotateCcw className="size-4" />
          </button>
          <button type="button" onClick={copy} className={bar} aria-label={L.copy} title={L.copy}>
            {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
          </button>
          <button type="button" onClick={download} className={cn(bar, "max-sm:hidden")} aria-label={L.download} title={L.download}>
            <Download className="size-4" />
          </button>
          <button type="button" onClick={() => file.current?.click()} className={cn(bar, "max-sm:hidden")} aria-label={I.open} title={I.open}>
            <FolderOpen className="size-4" />
          </button>
          <input ref={file} type="file" accept={lang === "c" ? ".c,.h,.txt" : ".py,.txt"} className="hidden" onChange={(e) => void openFile(e.target.files?.[0])} />
          <span className="relative">
            <button type="button" onClick={() => setMenu((m) => (m === "settings" ? null : "settings"))} className={bar} aria-label={I.settings} title={I.settings} aria-expanded={menu === "settings"}>
              <Settings2 className="size-4" />
            </button>
            {menu && (
              <div className="absolute right-0 top-10 z-20 w-64 rounded-2xl border border-border bg-card p-3 text-foreground shadow-xl" role="dialog">
                {menu === "settings" ? (
                  <div className="flex flex-col gap-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{I.fontSize}</span>
                      <span className="flex items-center gap-1">
                        <button type="button" onClick={() => setPref({ size: Math.max(11, prefs.size - 1) })} className="grid size-8 place-items-center rounded-lg bg-muted" aria-label="−">
                          <Minus className="size-4" />
                        </button>
                        <span className="w-8 text-center font-mono tabular-nums">{prefs.size}</span>
                        <button type="button" onClick={() => setPref({ size: Math.min(22, prefs.size + 1) })} className="grid size-8 place-items-center rounded-lg bg-muted" aria-label="+">
                          <Plus className="size-4" />
                        </button>
                      </span>
                    </div>
                    {(
                      [
                        ["wrap", I.wrap],
                        ["dark", I.dark],
                        ["input", I.showInput],
                      ] as const
                    ).map(([k, l]) => (
                      <label key={k} className="flex cursor-pointer items-center justify-between gap-2">
                        <span className="font-semibold">{l}</span>
                        <input type="checkbox" checked={prefs[k]} onChange={(e) => setPref({ [k]: e.target.checked })} className="size-4 accent-foreground" />
                      </label>
                    ))}
                    <button type="button" onClick={() => setMenu("keys")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
                      <Keyboard className="size-4" /> {I.shortcuts}
                    </button>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {I.keys.map(([k, v]) => (
                      <li key={k} className="flex items-center justify-between gap-2">
                        <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">{k}</kbd>
                        <span className="text-muted-foreground">{v}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </span>
          <button type="button" onClick={() => setFull((f) => !f)} className={bar} aria-label={full ? L.exitFullscreen : L.fullscreen} title={full ? L.exitFullscreen : L.fullscreen}>
            {full ? <Shrink className="size-4" /> : <Expand className="size-4" />}
          </button>
          <button type="button" onClick={busy ? P.stop : () => void run()} className={cn("ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-white transition active:scale-95", busy ? "bg-rose-500" : "bg-emerald-600 hover:bg-emerald-500")} title="Ctrl + Enter">
            {busy ? <Square className="size-3.5" /> : <Play className="size-4 fill-current" />} {busy ? L.stop : L.run}
          </button>
        </div>

        <div className={cn("grid", full && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
          <div className="min-w-0">
            <CodeEditor value={code} onChange={update} lang={lang} label={caption ?? L.code} minHeight={full ? 420 : minHeight} onRun={() => void run()} fontSize={prefs.size} wrap={prefs.wrap} dark={prefs.dark} marks={P.marks} onCursor={setPos} className="rounded-none border-0" />
            {/* Status bar. */}
            <div className="flex items-center gap-3 border-t border-white/10 bg-ide-bar px-3 py-1 font-mono text-[11px] text-white/50">
              <span>{I.lineCol.replace("{l}", String(pos.line)).replace("{c}", String(pos.col))}</span>
              <span>{I.lines.replace("{n}", String(pos.lines))}</span>
              {pos.selected > 0 && <span>({pos.selected})</span>}
              <span className="ml-auto max-sm:hidden">Ctrl + Enter → {I.run}</span>
            </div>
          </div>

          <div className={cn("min-w-0 border-t border-white/10", full && "lg:border-l lg:border-t-0")}>
            <ProgramPanel P={P} L={L} size={prefs.size} showInput={prefs.input} />
          </div>
        </div>
      </div>

      {/* Help and keeping it. */}
      <div className="flex flex-wrap items-center gap-1.5">
        {lang === "c" && (
          <button type="button" aria-expanded={!!trace} onClick={() => setTrace(trace ? null : { code, input })} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", trace ? "bg-foreground text-background" : "bg-muted")}>
            <ListChecks className="size-3.5" /> {trace ? I.traceClose : I.trace}
          </button>
        )}
        {tutor && result && !result.ok && (
          <button type="button" onClick={() => openSathi({ draft: true, mode: "mistake", code, lang, output: `${out}\n${result.error ?? ""}`, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1.5 text-xs font-semibold text-foreground">
            <Lightbulb className="size-3.5" /> {L.askMistake}
          </button>
        )}
        {tutor && (
          <button type="button" onClick={() => openSathi({ draft: true, mode: "code", code, lang, output: out, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
            <MessageCircleQuestion className="size-3.5" /> {L.askExplain}
          </button>
        )}
        {saveable && user && (
          <button type="button" onClick={save} disabled={saving === "saving"} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold disabled:opacity-60">
            {saving === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {saving === "error" ? L.saveFailed : L.saveProject}
          </button>
        )}
      </div>
      {trace && <TraceLab L={L} code={trace.code} input={trace.input} />}
    </div>
  );
}
