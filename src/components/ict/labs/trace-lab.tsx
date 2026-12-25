"use client";

import { ChevronLeft, ChevronRight, Loader2, Pause, Play, RotateCcw } from "@/components/icons";
import { useEffect, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { TRACE_PRESETS } from "@/lib/ict/trace-presets";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { traceC, type TraceStep } from "../runner";
import { chip, LabFrame, useLabUse } from "./shared";

/**
 * Programming Logic Lab: runs a C program one line at a time (in the browser) and shows which
 * line is next and every variable's value at that moment — loops and function calls made visible.
 */
export function TraceLab({ L, preset: p0 = "sum-loop", code: c0 }: { L: IctLabels; preset?: string; code?: string }) {
  const T = L.trace;
  const [preset, setPreset] = useState(p0 in TRACE_PRESETS ? p0 : "sum-loop");
  const [code, setCode] = useState(c0 ?? TRACE_PRESETS[preset].code);
  const [steps, setSteps] = useState<TraceStep[] | null>(null);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const mark = useLabUse();

  const trace = async (src = code) => {
    mark();
    setBusy(true);
    setError("");
    const r = await traceC(src, TRACE_PRESETS[preset]?.input ?? "");
    setBusy(false);
    if (!r.ok || !r.steps) {
      setSteps(null);
      setError(r.timedOut ? "অনেক সময় লাগছে — লুপ ছোট করে চেষ্টা করো।" : (r.error ?? "চালানো গেল না"));
      return;
    }
    setSteps(r.steps);
    setFinished(!!r.finished);
    setI(0);
    setEditing(false);
  };
  useEffect(() => {
    if (!playing || !steps) return;
    if (i >= steps.length - 1) {
      queueMicrotask(() => setPlaying(false));
      return;
    }
    const id = setTimeout(() => setI((x) => x + 1), 700);
    return () => clearTimeout(id);
  }, [playing, i, steps]);

  const step = steps?.[i];
  const prev = steps?.[i - 1];
  const lines = code.split("\n");

  return (
    <LabFrame>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(TRACE_PRESETS).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setPreset(k);
              setCode(v.code);
              setSteps(null);
              setEditing(false);
            }}
            className={chip(k === preset)}
          >
            {v.label}
          </button>
        ))}
      </div>
      {!steps || editing ? (
        <div className="mt-3 flex flex-col gap-2">
          <CodeEditor value={code} onChange={setCode} lang="c" label="C" minHeight={200} onRun={() => trace()} />
          <button type="button" onClick={() => trace()} disabled={busy} className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.trace}
          </button>
          {error && <pre className="whitespace-pre-wrap rounded-2xl bg-danger-soft p-3 text-sm">{error}</pre>}
        </div>
      ) : (
        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <ol className="nd-scroll-thin max-h-[420px] overflow-auto rounded-2xl border border-border bg-card py-2 font-mono text-[13px] leading-6">
            {lines.map((l, k) => (
              <li key={k} className={cn("flex gap-3 px-3", step?.line === k + 1 && "bg-warning-soft")}>
                <span className="w-6 shrink-0 select-none text-right text-muted-foreground">{k + 1}</span>
                <span className="whitespace-pre">{step?.line === k + 1 ? "▶ " : "  "}{l}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0} aria-label={T.back} className="grid size-10 place-items-center rounded-full bg-muted disabled:opacity-30">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? T.pause : T.play} className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
              <button type="button" onClick={() => setI((x) => Math.min(steps.length - 1, x + 1))} disabled={i >= steps.length - 1} aria-label={T.step} className="grid size-10 place-items-center rounded-full bg-muted disabled:opacity-30">
                <ChevronRight className="size-5" />
              </button>
              <button type="button" onClick={() => (setI(0), setPlaying(false))} aria-label={T.restart} className="grid size-10 place-items-center rounded-full hover:bg-muted">
                <RotateCcw className="size-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {T.steps.replace("{i}", String(i + 1)).replace("{n}", String(steps.length))} · {T.line.replace("{n}", String(step?.line ?? "–"))}
              {i === steps.length - 1 && (finished ? ` · ${T.finished}` : ` · ${T.cut}`)}
            </p>
            <div className="rounded-2xl bg-muted/60 p-3">
              <p className="mb-1.5 text-xs font-bold text-muted-foreground">{T.vars}</p>
              {!step?.vars.length ? (
                <p className="text-xs text-muted-foreground">{T.noVars}</p>
              ) : (
                <table className="w-full font-mono text-sm">
                  <tbody>
                    {step.vars.map((v) => {
                      const was = prev?.vars.find((x) => x.name === v.name)?.value;
                      const changed = prev && was !== v.value;
                      return (
                        <tr key={v.name} className={cn(changed && "bg-warning-soft")}>
                          <td className="py-0.5 pr-2 text-xs text-muted-foreground">{v.type}</td>
                          <td className="py-0.5 pr-2 font-bold">{v.name}</td>
                          <td className="break-all py-0.5">{v.value}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="rounded-2xl bg-[#0f1115] p-3 text-[#e6e6e6]">
              <p className="mb-1 text-xs font-semibold text-white/60">{L.output}</p>
              <pre className="min-h-6 whitespace-pre-wrap font-mono text-xs">{step?.out ?? ""}</pre>
            </div>
            <button type="button" onClick={() => setEditing(true)} className="text-left text-sm font-semibold underline">
              {T.edit}
            </button>
          </div>
        </div>
      )}
    </LabFrame>
  );
}
