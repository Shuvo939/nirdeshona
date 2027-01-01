"use client";

import { Check, Copy, Download, Expand, FolderOpen, Keyboard, Lightbulb, ListChecks, Loader2, MessageCircleQuestion, Minus, Play, Plus, RotateCcw, Save, Settings2, Shrink, Square, Trash2, X } from "@/components/icons";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import { lockScroll } from "@/lib/browser/scroll-lock";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { changedLines, findKnobs, sweepValues, turn } from "@/lib/ict/tune";
import { cn } from "@/lib/utils";

import { CodeEditor, type Mark } from "./code-editor";
import { KnobPanel } from "./knobs";
import { hintsC } from "@/lib/ict/hints";

import { AskLine, echoed, type Typed } from "./ask-line";
import { langLoaded, noteActivity, runC, runPython, stopRun, type RunResult } from "./runner";
import { openSathi } from "@/components/help/open-sathi";

const TraceLab = dynamic(() => import("./labs/trace-lab").then((m) => m.TraceLab), { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-3xl bg-card" /> });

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

type Run = { at: number; out: string; error?: string; ok: boolean; timedOut?: boolean; ms: number; input: string; code: string };
/** One program run many times: with other inputs, or with other values of one knob. */
type Batch = { from: "in" | "tune"; head: string; rows: { label: string; out: string; ok: boolean }[] };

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
  const [out, setOut] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  /** What was typed while the program waited, and where in the output. */
  const [typed, setTyped] = useState<Typed>({ now: 0, lines: [] });
  const [copied, setCopied] = useState<"code" | "out" | null>(null);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState<"idle" | "saving" | "error">("idle");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT);
  const [panel, setPanel] = useState<"out" | "in" | "tune" | "hist">("out");
  const [menu, setMenu] = useState<null | "settings" | "keys">(null);
  const [pos, setPos] = useState({ line: 1, col: 1, lines: initial.split("\n").length, selected: 0 });
  const [runs, setRuns] = useState<Run[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const [ran, setRan] = useState<string | null>(null);
  const [more, setMore] = useState<string[]>([]);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [trace, setTrace] = useState<{ code: string; input: string } | null>(null);
  const knobs = useMemo(() => findKnobs(code, lang), [code, lang]);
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

  const run = useCallback(
    async (live = false, more?: Typed & { over?: boolean }) => {
      if (busy) return;
      const session = more ?? { now: Date.now(), lines: [] };
      setTyped({ now: session.now, lines: session.lines });
      setBusy(true);
      // A run started by turning a value keeps the last output in place until the new one is there.
      if (!live) {
        if (!more) {
          setOut("");
          setResult(null);
        }
        setPanel("out");
        setLoading(!langLoaded(lang));
      }
      let text = "";
      const r = await (lang === "c" ? runC : runPython)(
        code,
        input + session.lines.map((x) => `${x.text}\n`).join(""),
        (s) => {
          text += s;
          setLoading(false);
          if (!live && !more) setOut(text);
        },
        // With an empty input box a program that reads stops and asks, as in a real terminal.
        { ask: !live && !input.trim() && !more?.over, now: session.now },
      );
      setLoading(false);
      if (r.stopped) r.error = L.stop;
      const all = r.out || text;
      setBefore(ran === null ? null : out);
      setRan(`${code}\0${input}`);
      setOut(all);
      setResult(r);
      setBusy(false);
      setMarks([...(r.errors ?? []), ...(lang === "c" ? hintsC(code).filter((h) => !r.errors?.some((e) => e.line === h.line)).map((h) => ({ ...h, note: true })) : [])]);
      if (!live && !r.wants) {
        setRuns((x) => [{ at: Date.now(), out: all, error: r.error, ok: r.ok, timedOut: r.timedOut, ms: r.ms, input, code }, ...x].slice(0, 8));
        noteActivity("run");
      }
      onResult?.(r);
    },
    [busy, code, input, lang, onResult, L.stop, out, ran],
  );

  // While the values are open, a change runs the program again by itself (Python only once it is loaded).
  const auto = panel === "tune" && !busy && ran !== `${code}\0${input}` && (lang === "c" || ran !== null);
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => void run(true), 300);
    return () => clearTimeout(t);
  }, [auto, run]);

  const runMany = async (from: Batch["from"], head: string, list: { label: string; code: string; input: string }[]) => {
    if (busy) return;
    setBusy(true);
    setLoading(!langLoaded(lang));
    const rows: Batch["rows"] = [];
    for (const x of list) {
      const r = await (lang === "c" ? runC : runPython)(x.code, x.input);
      setLoading(false);
      if (r.stopped) break;
      rows.push({ label: x.label, out: [r.out.trimEnd(), r.error].filter(Boolean).join("\n"), ok: r.ok });
      setBatch({ from, head, rows: [...rows] });
    }
    setBusy(false);
    noteActivity("run");
  };
  const changed = before && out && result && before !== out ? changedLines(before, out) : null;

  const stop = () => stopRun(lang);

  const reset = async () => {
    if (code !== initial && !(await confirm({ title: L.resetConfirm, text: L.resetText, mode: "forever", confirmLabel: L.reset, icon: <RotateCcw /> }))) return;
    update(initial);
    setInput(initialInput);
    setOut("");
    setResult(null);
    setBefore(null);
    setRan(null);
    setBatch(null);
    setMarks([]);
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
    const free = lockScroll();
    return () => {
      document.removeEventListener("keydown", k);
      free();
    };
  }, [full]);

  const notes = marks.filter((m) => m.note);
  const status = result && !result.wants ? (result.timedOut ? "timeout" : result.ok ? "ok" : "error") : null;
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
          <button type="button" onClick={busy ? stop : () => void run()} className={cn("ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-white transition active:scale-95", busy ? "bg-rose-500" : "bg-emerald-600 hover:bg-emerald-500")} title="Ctrl + Enter">
            {busy ? <Square className="size-3.5" /> : <Play className="size-4 fill-current" />} {busy ? L.stop : L.run}
          </button>
        </div>

        <div className={cn("grid", full && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
          <div className="min-w-0">
            <CodeEditor value={code} onChange={update} lang={lang} label={caption ?? L.code} minHeight={full ? 420 : minHeight} onRun={() => void run()} fontSize={prefs.size} wrap={prefs.wrap} dark={prefs.dark} marks={marks} onCursor={setPos} className="rounded-none border-0" />
            {/* Status bar. */}
            <div className="flex items-center gap-3 border-t border-white/10 bg-ide-bar px-3 py-1 font-mono text-[11px] text-white/50">
              <span>{I.lineCol.replace("{l}", String(pos.line)).replace("{c}", String(pos.col))}</span>
              <span>{I.lines.replace("{n}", String(pos.lines))}</span>
              {pos.selected > 0 && <span>({pos.selected})</span>}
              <span className="ml-auto max-sm:hidden">Ctrl + Enter → {I.run}</span>
            </div>
          </div>

          <div className={cn("min-w-0 border-t border-white/10", full && "lg:border-l lg:border-t-0")}>
            <div role="tablist" className="flex items-center gap-1 overflow-x-auto bg-ide-bar px-1.5 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ["out", I.outTab],
                  ...(prefs.input ? ([["in", I.inTab]] as const) : []),
                  ["tune", I.tuneTab],
                  ["hist", `${I.histTab}${runs.length ? ` · ${runs.length}` : ""}`],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={panel === k} onClick={() => setPanel(k as typeof panel)} className={cn("shrink-0 whitespace-nowrap rounded-t-lg px-3 max-sm:px-2.5 py-1.5 text-xs font-semibold transition", panel === k ? "bg-ide text-white" : "text-white/55 hover:text-white")}>
                  {l}
                  {k === "in" && input && <span className="ml-1 inline-block size-1.5 rounded-full bg-amber-400 align-middle" />}
                </button>
              ))}
            </div>
            {(busy || status) && (
              <div className="flex min-h-9 items-center gap-1.5 px-3 pt-1.5 text-[11px]">
                {busy && (
                  <span className="inline-flex items-center gap-1 text-white/70">
                    <Loader2 className="size-3 animate-spin" /> {loading ? (lang === "c" ? L.loadingC : L.loadingPython) : L.running}
                  </span>
                )}
                {status && (
                  <span className={cn("rounded-full px-2 py-0.5 font-semibold", status === "ok" ? "bg-emerald-500/15 text-emerald-300" : status === "timeout" ? "bg-amber-500/15 text-amber-300" : "bg-rose-500/15 text-rose-300")}>
                    {status === "ok" ? L.ok : status === "timeout" ? L.timeout : L.error}
                  </span>
                )}
                {result && !result.timedOut && <span className="text-white/40">{L.ms.replace("{n}", String(Math.round(result.ms)))}</span>}
                {panel === "out" && result && (
                  <span className="ml-auto flex">
                    <button type="button" onClick={() => copy("out")} className={cn(bar, "size-7")} aria-label={I.copyOut} title={I.copyOut}>
                      {copied === "out" ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
                    </button>
                    <button type="button" onClick={() => (setOut(""), setResult(null), setBefore(null), setRan(null))} className={cn(bar, "size-7")} aria-label={I.clear} title={I.clear}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                )}
              </div>
            )}
            <div className="text-ide-text" aria-live="polite">
              {panel === "tune" && (
                <div className="border-b border-white/10 p-3">
                  {knobs.length === 0 ? (
                    <p className="text-sm text-white/60">{I.tuneNone}</p>
                  ) : (
                    <>
                      <p className="mb-2 text-xs text-white/60">{lang === "python" && ran === null ? I.tuneFirst : I.tuneHint}</p>
                      <KnobPanel
                        dark
                        knobs={knobs}
                        onTurn={(k, v) => (update(turn(code, k, v)), setBatch(null))}
                        sweepLabel={I.sweep}
                        onSweep={(k) => k.kind === "number" && void runMany("tune", k.name, sweepValues(k.value, k.step).map((v) => ({ label: String(v), code: turn(code, k, v), input })))}
                      />
                    </>
                  )}
                </div>
              )}
              {panel === "in" && (
                <div className="flex flex-col gap-2 p-2">
                  {[input, ...more].map((v, i) => (
                    <div key={i} className="relative">
                      <textarea
                        value={v}
                        onChange={(e) => (i ? setMore((m) => m.map((x, j) => (j === i - 1 ? e.target.value : x))) : setInput(e.target.value))}
                        rows={more.length ? 2 : 4}
                        spellCheck={false}
                        placeholder={L.inputPh}
                        aria-label={`${L.input} ${i + 1}`}
                        className="block w-full resize-y rounded-xl border border-white/10 bg-ide-deep px-3 py-2 pr-10 font-mono text-sm text-white outline-none placeholder:text-white/35 focus:border-white/30"
                      />
                      {i > 0 && (
                        <button type="button" onClick={() => setMore((m) => m.filter((_, j) => j !== i - 1))} className={cn(bar, "absolute right-1 top-1")} aria-label={I.dropInput} title={I.dropInput}>
                          <X className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-1.5">
                    {more.length < 7 && (
                      <button type="button" onClick={() => setMore((m) => [...m, ""])} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white">
                        <Plus className="size-3.5" /> {I.addInput}
                      </button>
                    )}
                    {more.length > 0 && (
                      <button type="button" disabled={busy} onClick={() => void runMany("in", L.input, [input, ...more].map((x) => ({ label: x.trim().replace(/\s+/g, " ") || "—", code, input: x })))} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white disabled:opacity-50">
                        <Play className="size-3.5 fill-current" /> {I.runInputs}
                      </button>
                    )}
                  </div>
                </div>
              )}
              {batch && batch.from === panel && (
                <div className="nd-scroll-thin max-h-80 overflow-auto border-b border-white/10 px-3 pb-2">
                  <table className="w-full text-left font-mono text-[13px]">
                    <thead className="sticky top-0 bg-ide text-xs text-white/60">
                      <tr>
                        <th className="py-1.5 pr-4">{batch.head}</th>
                        <th className="w-full py-1.5">{L.output}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batch.rows.map((x, i) => (
                        <tr key={i} className="border-t border-white/10 align-top">
                          <td className="max-w-32 break-words py-1.5 pr-4 font-bold text-white">{x.label}</td>
                          <td className={cn("whitespace-pre-wrap break-words py-1.5", !x.ok && "text-rose-300")}>{x.out || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {(panel === "out" || (panel === "tune" && (knobs.length > 0 || result))) && (
                <>
                  <pre className="nd-scroll-thin max-h-72 min-h-20 overflow-auto whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-[13px] leading-relaxed" style={{ fontSize: Math.max(12, prefs.size - 1) }}>
                    {changed && !typed.lines.length ? out.split("\n").map((l, i) => <span key={i} className={cn("-ml-2 block border-l-2 pl-1.5", changed[i] && l ? "border-emerald-400 bg-emerald-500/10" : "border-transparent")}>{l || " "}</span>) : echoed(out, typed.lines)}
                    {!out && !result && !busy && <span className="text-white/40">{L.outputEmpty}</span>}
                    {result?.error && <span className="mt-1 block text-rose-300">{result.error}</span>}
                    {result?.wants && !busy && <AskLine label={I.ask} over={I.askOver} onLine={(text) => void run(false, { now: typed.now, lines: [...typed.lines, { at: out.length, text }] })} onOver={() => void run(false, { ...typed, over: true })} />}
                  </pre>
                  {notes.length > 0 && (
                    <ul className="mx-3 mb-2.5 flex flex-col gap-1 rounded-xl bg-amber-500/10 px-3 py-2 text-[13px] text-amber-200">
                      {notes.map((n) => (
                        <li key={`${n.line}${n.text}`}>
                          <b>{I.noteLine.replace("{n}", String(n.line))}</b> {n.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {!typed.lines.length && changed?.some((m, i) => m && out.split("\n")[i]) && <p className="px-3 pb-2 text-[11px] text-white/45">{I.changedNote}</p>}
                </>
              )}
              {panel === "hist" && (
                <div className="nd-scroll-thin max-h-72 min-h-20 overflow-auto p-2">
                  {runs.length === 0 ? (
                    <p className="px-1 py-2 text-xs text-white/40">{I.historyEmpty}</p>
                  ) : (
                    <ol className="flex flex-col gap-1">
                      {runs.map((r, i) => (
                        <li key={r.at} className="flex items-center">
                          <button type="button" onClick={() => (setOut(r.out), setResult({ ok: r.ok, out: r.out, error: r.error, ms: r.ms, timedOut: r.timedOut }), setPanel("out"))} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white/5">
                            <span className={cn("size-2 shrink-0 rounded-full", r.timedOut ? "bg-amber-400" : r.ok ? "bg-emerald-400" : "bg-rose-400")} />
                            <span className="font-mono text-white/60">#{runs.length - i}</span>
                            <span className="min-w-0 flex-1 truncate font-mono text-white/80">{(r.error ?? r.out).split("\n")[0] || "—"}</span>
                            <span className="font-mono text-white/40">{Math.round(r.ms)} ms</span>
                          </button>
                          {r.code !== code && (
                            <button type="button" onClick={() => (update(r.code), setInput(r.input))} className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                              {I.restoreCode}
                            </button>
                          )}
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
