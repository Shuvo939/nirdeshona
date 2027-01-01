"use client";

import { Check, Copy, Loader2, Play, Plus, Trash2, X } from "@/components/icons";
import { useState, type ReactNode } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { sweepValues, turn } from "@/lib/ict/tune";
import { cn } from "@/lib/utils";

import { AskLine, echoed } from "./ask-line";
import { KnobPanel } from "./knobs";
import type { Program } from "./use-program";

const BAR = "grid size-8 shrink-0 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40";

/**
 * Beside or under the code: output, input (one or many), the values in the code to turn live, and the last runs.
 * The same in lessons, labs, challenges, creative questions and the studio. `extra`: more tabs of whoever shows it.
 */
/** The panel's tabs, for whoever draws them in its own bar. */
export function programTabs(P: Program, L: IctLabels, extra: { id: string; label: string }[] = [], input = true): { id: string; label: string; dot?: boolean }[] {
  const I = L.ide;
  return [
    { id: "out", label: I.outTab },
    ...(input ? [{ id: "in", label: I.inTab, dot: !!P.input }] : []),
    ...(P.lang === "js" ? [] : [{ id: "tune", label: I.tuneTab }]),
    ...extra,
    { id: "hist", label: `${I.histTab}${P.runs.length ? ` · ${P.runs.length}` : ""}` },
  ];
}

export function ProgramPanel({ P, L, size, showInput = true, fill, bare, onLine, extra = [], only }: { P: Program; L: IctLabels; size: number; showInput?: boolean; /** Takes its box's height and scrolls inside. */ fill?: boolean; /** Its tabs are drawn outside. */ bare?: boolean; /** Goes to a line of the code. */ onLine?: (line: number, file?: string) => void; extra?: { id: string; label: string; view: ReactNode }[]; /** Just these tabs. */ only?: string[] }) {
  const I = L.ide;
  const { lang, code, setCode, input, setInput, out, result, busy, loading, marks, typed, panel, setPanel, runs, ran, more, setMore, batch, setBatch, knobs, run, runMany, status, changed } = P;
  const [copied, setCopied] = useState(false);
  const notes = marks.filter((m) => m.note);
  const copy = () =>
    void navigator.clipboard?.writeText(`${out}${result?.error ? `\n${result.error}` : ""}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  return (
    <div className={cn("min-w-0", fill && "flex h-full min-h-0 flex-col")}>
      {!bare && (
        <div role="tablist" className="flex items-center gap-1 overflow-x-auto bg-ide-bar px-1.5 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {programTabs(P, L, extra, showInput).filter((t) => !only || only.includes(t.id)).map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} onClick={() => setPanel(t.id)} className={cn("shrink-0 whitespace-nowrap rounded-t-lg px-3 max-sm:px-2.5 py-1.5 text-xs font-semibold transition", panel === t.id ? "bg-ide text-white" : "text-white/55 hover:text-white")}>
              {t.label}
              {t.dot && <span className="ml-1 inline-block size-1.5 rounded-full bg-amber-400 align-middle" />}
            </button>
          ))}
        </div>
      )}
      {(busy || status) && !extra.some((e) => e.id === panel) && (
        <div className="flex min-h-9 items-center gap-1.5 px-3 pt-1.5 text-[11px]">
          {busy && (
            <span className="inline-flex items-center gap-1 text-white/70">
              <Loader2 className="size-3 animate-spin" /> {loading ? (lang === "python" ? L.loadingPython : L.loadingC) : L.running}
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
              <button type="button" onClick={copy} className={cn(BAR, "size-7")} aria-label={I.copyOut} title={I.copyOut}>
                {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
              </button>
              <button type="button" onClick={P.clear} className={cn(BAR, "size-7")} aria-label={I.clear} title={I.clear}>
                <Trash2 className="size-3.5" />
              </button>
            </span>
          )}
        </div>
      )}
      <div className={cn("text-ide-text", fill && "nd-scroll-thin min-h-0 flex-1 overflow-y-auto")} aria-live="polite">
        {extra.find((x) => x.id === panel)?.view}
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
                  onTurn={(k, v) => (setCode(turn(code, k, v)), setBatch(null))}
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
                  <button type="button" onClick={() => setMore((m) => m.filter((_, j) => j !== i - 1))} className={cn(BAR, "absolute right-1 top-1")} aria-label={I.dropInput} title={I.dropInput}>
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
            <pre className={cn("nd-scroll-thin min-h-20 overflow-auto whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-[13px] leading-relaxed", !fill && "max-h-72")} style={{ fontSize: Math.max(12, size - 1) }}>
              {changed && !typed.lines.length ? out.split("\n").map((l, i) => <span key={i} className={cn("-ml-2 block border-l-2 pl-1.5", changed[i] && l ? "border-emerald-400 bg-emerald-500/10" : "border-transparent")}>{l || " "}</span>) : echoed(out, typed.lines)}
              {!out && !result && !busy && <span className="text-white/40">{L.outputEmpty}</span>}
              {result?.error && <span className="mt-1 block text-rose-300">{result.error}</span>}
              {onLine && !!result?.errors?.length && (
                <span className="mt-2 flex flex-wrap gap-1.5 font-sans">
                  {result.errors.slice(0, 5).map((e, i) => (
                    <button key={i} type="button" onClick={() => onLine(e.line, e.file)} className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300">
                      {I.goLine.replace("{n}", String(e.line))}
                    </button>
                  ))}
                </span>
              )}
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
          <div className={cn("nd-scroll-thin min-h-20 overflow-auto p-2", !fill && "max-h-72")}>
            {runs.length === 0 ? (
              <p className="px-1 py-2 text-xs text-white/40">{I.historyEmpty}</p>
            ) : (
              <ol className="flex flex-col gap-1">
                {runs.map((r, i) => (
                  <li key={r.at} className="flex items-center">
                    <button type="button" onClick={() => P.showRun(r)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white/5">
                      <span className={cn("size-2 shrink-0 rounded-full", r.timedOut ? "bg-amber-400" : r.ok ? "bg-emerald-400" : "bg-rose-400")} />
                      <span className="font-mono text-white/60">#{runs.length - i}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-white/80">{(r.error ?? r.out).split("\n")[0] || "—"}</span>
                      <span className="font-mono text-white/40">{Math.round(r.ms)} ms</span>
                    </button>
                    {r.code !== code && (
                      <button type="button" onClick={() => (setCode(r.code), setInput(r.input))} className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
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
  );
}
