"use client";

import { Check, Copy, Download, Expand, FolderOpen, Keyboard, Lightbulb, Loader2, MessageCircleQuestion, Minus, Play, Plus, RotateCcw, Save, Settings2, Shrink, Square, Trash2 } from "@/components/icons";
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

type Prefs = { size: number; wrap: boolean; dark: boolean; input: boolean };
const PREFS = "nd.code.prefs";
const DEFAULT: Prefs = { size: 14, wrap: true, dark: true, input: true };
function readPrefs(): Prefs {
  try {
    return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(PREFS) ?? "{}") as Partial<Prefs>) };
  } catch {
    return DEFAULT;
  }
}

type Run = { at: number; out: string; error?: string; ok: boolean; timedOut?: boolean; ms: number; input: string };

/**
 * One runnable program, IDE style: a file tab and toolbar, the editor (size, wrapping and dark look
 * are the learner's, remembered on this device), a status bar with the cursor, and an output panel
 * with input, output and the last runs. Used in lessons, labs, the playground and any article.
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
  onResult?: (r: RunResult) => void;
  saveable?: boolean;
  /** The AI tutor's help buttons (only where the tutor panel is on the page). */
  tutor?: boolean;
}) {
  const I = L.ide;
  const [code, setCode] = useState(initial);
  const [input, setInput] = useState(initialInput);
  const [out, setOut] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingPy, setLoadingPy] = useState(false);
  const [copied, setCopied] = useState<"code" | "out" | null>(null);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState<"idle" | "saving" | "error">("idle");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT);
  const [panel, setPanel] = useState<"out" | "in" | "hist">("out");
  const [menu, setMenu] = useState<null | "settings" | "keys">(null);
  const [pos, setPos] = useState({ line: 1, col: 1, lines: initial.split("\n").length, selected: 0 });
  const [runs, setRuns] = useState<Run[]>([]);
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const fileName = lang === "c" ? "main.c" : "main.py";

  useEffect(() => {
    queueMicrotask(() => setPrefs(readPrefs()));
  }, []);
  const setPref = (p: Partial<Prefs>) =>
    setPrefs((x) => {
      const n = { ...x, ...p };
      try {
        localStorage.setItem(PREFS, JSON.stringify(n));
      } catch {}
      return n;
    });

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
    setPanel("out");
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
    setRuns((x) => [{ at: Date.now(), out: r.out || live, error: r.error, ok: r.ok, timedOut: r.timedOut, ms: r.ms, input }, ...x].slice(0, 8));
    onResult?.(r);
    noteActivity("run");
  }, [busy, code, input, lang, onResult, L.stop]);

  const stop = () => stopRun(lang);

  const reset = async () => {
    if (code !== initial && !(await confirm({ title: L.resetConfirm, text: L.resetText, mode: "forever", confirmLabel: L.reset, icon: <RotateCcw /> }))) return;
    update(initial);
    setInput(initialInput);
    setOut("");
    setResult(null);
  };

  const copy = (what: "code" | "out") =>
    void navigator.clipboard?.writeText(what === "code" ? code : `${out}${result?.error ? `\n${result.error}` : ""}`).then(() => {
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    });
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };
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
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [full]);

  const status = result ? (result.timedOut ? "timeout" : result.ok ? "ok" : "error") : null;
  const bar = "grid size-8 shrink-0 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40";

  return (
    <div ref={box} className={cn("not-prose flex flex-col gap-2", full && "fixed inset-0 z-[70] overflow-y-auto bg-background p-2 sm:p-4")}>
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
          <button type="button" onClick={() => copy("code")} className={bar} aria-label={L.copy} title={L.copy}>
            {copied === "code" ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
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
          <button type="button" onClick={busy ? stop : run} className={cn("ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-white transition active:scale-95", busy ? "bg-rose-500" : "bg-emerald-600 hover:bg-emerald-500")} title="Ctrl + Enter">
            {busy ? <Square className="size-3.5" /> : <Play className="size-4 fill-current" />} {busy ? L.stop : L.run}
          </button>
        </div>

        <div className={cn("grid", full && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
          <div className="min-w-0">
            <CodeEditor value={code} onChange={update} lang={lang} label={caption ?? L.code} minHeight={full ? 420 : minHeight} onRun={run} fontSize={prefs.size} wrap={prefs.wrap} dark={prefs.dark} onCursor={setPos} className="rounded-none border-0" />
            {/* Status bar. */}
            <div className="flex items-center gap-3 border-t border-white/10 bg-ide-bar px-3 py-1 font-mono text-[11px] text-white/50">
              <span>{I.lineCol.replace("{l}", String(pos.line)).replace("{c}", String(pos.col))}</span>
              <span>{I.lines.replace("{n}", String(pos.lines))}</span>
              {pos.selected > 0 && <span>({pos.selected})</span>}
              <span className="ml-auto max-sm:hidden">Ctrl + Enter → {I.run}</span>
            </div>
          </div>

          <div className={cn("min-w-0 border-t border-white/10", full && "lg:border-l lg:border-t-0")}>
            <div role="tablist" className="flex items-center gap-1 bg-ide-bar px-1.5 pt-1.5">
              {(
                [
                  ["out", I.outTab],
                  ...(prefs.input ? ([["in", I.inTab]] as const) : []),
                  ["hist", `${I.histTab}${runs.length ? ` · ${runs.length}` : ""}`],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={panel === k} onClick={() => setPanel(k as typeof panel)} className={cn("rounded-t-lg px-3 py-1.5 text-xs font-semibold transition", panel === k ? "bg-ide text-white" : "text-white/55 hover:text-white")}>
                  {l}
                  {k === "in" && input && <span className="ml-1 inline-block size-1.5 rounded-full bg-amber-400 align-middle" />}
                </button>
              ))}
              <span className="ml-auto flex items-center gap-1 pb-1 text-[11px]">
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
                {result && !result.timedOut && <span className="text-white/40">{L.ms.replace("{n}", String(Math.round(result.ms)))}</span>}
                {panel === "out" && (out || result) && (
                  <>
                    <button type="button" onClick={() => copy("out")} className={cn(bar, "size-7")} aria-label={I.copyOut} title={I.copyOut}>
                      {copied === "out" ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
                    </button>
                    <button type="button" onClick={() => (setOut(""), setResult(null))} className={cn(bar, "size-7")} aria-label={I.clear} title={I.clear}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="text-ide-text" aria-live="polite">
              {panel === "out" && (
                <pre className="nd-scroll-thin max-h-72 min-h-20 overflow-auto whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-[13px] leading-relaxed" style={{ fontSize: Math.max(12, prefs.size - 1) }}>
                  {out || (!result && !busy ? <span className="text-white/40">{L.outputEmpty}</span> : null)}
                  {result?.error && <span className="mt-1 block text-rose-300">{result.error}</span>}
                </pre>
              )}
              {panel === "in" && (
                <label className="block p-2">
                  <span className="sr-only">{L.input}</span>
                  <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} spellCheck={false} placeholder={L.inputPh} className="w-full resize-y rounded-xl border border-white/10 bg-ide-deep px-3 py-2 font-mono text-sm text-white outline-none placeholder:text-white/35 focus:border-white/30" />
                </label>
              )}
              {panel === "hist" && (
                <div className="nd-scroll-thin max-h-72 min-h-20 overflow-auto p-2">
                  {runs.length === 0 ? (
                    <p className="px-1 py-2 text-xs text-white/40">{I.historyEmpty}</p>
                  ) : (
                    <ol className="flex flex-col gap-1">
                      {runs.map((r, i) => (
                        <li key={r.at}>
                          <button type="button" onClick={() => (setOut(r.out), setResult({ ok: r.ok, out: r.out, error: r.error, ms: r.ms, timedOut: r.timedOut }), setPanel("out"))} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white/5">
                            <span className={cn("size-2 shrink-0 rounded-full", r.timedOut ? "bg-amber-400" : r.ok ? "bg-emerald-400" : "bg-rose-400")} />
                            <span className="font-mono text-white/60">#{runs.length - i}</span>
                            <span className="min-w-0 flex-1 truncate font-mono text-white/80">{(r.error ?? r.out).split("\n")[0] || "—"}</span>
                            <span className="font-mono text-white/40">{Math.round(r.ms)} ms</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Help and keeping it. */}
      <div className="flex flex-wrap items-center gap-1.5">
        {tutor && result && !result.ok && (
          <button type="button" onClick={() => askTutor({ mode: "mistake", code, lang, output: `${out}\n${result.error ?? ""}`, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1.5 text-xs font-semibold text-foreground">
            <Lightbulb className="size-3.5" /> {L.askMistake}
          </button>
        )}
        {tutor && (
          <button type="button" onClick={() => askTutor({ mode: "code", code, lang, output: out, lesson })} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
            <MessageCircleQuestion className="size-3.5" /> {L.askExplain}
          </button>
        )}
        {saveable && user && (
          <button type="button" onClick={save} disabled={saving === "saving"} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold disabled:opacity-60">
            {saving === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {saving === "error" ? L.saveFailed : L.saveProject}
          </button>
        )}
      </div>
    </div>
  );
}
