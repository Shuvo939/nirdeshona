"use client";

import { useMemo, useState } from "react";

import { Loader2, Play, RotateCcw } from "@/components/icons";
import { PlayerBar, usePlayer } from "@/components/course-kit/bench";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { cn } from "@/lib/utils";

import type { Mark } from "../code-editor";
import { traceC, tracePython, type CodeFile, type TraceStep } from "../runner";

/** A program walked through one line at a time: the line lights up in the editor, its variables are told here. */
export function useSteps(lang: "c" | "python", files: CodeFile[], input: string) {
  const src = JSON.stringify([files, input]);
  const [got, setGot] = useState<{ src: string; n: number; steps: TraceStep[]; finished: boolean; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fresh = got?.src === src;
  const player = usePlayer(got?.steps.length || 1, String(got?.n ?? 0));
  const alone = lang === "python" || files.filter((f) => f.name.endsWith(".c")).length < 2;
  const start = async () => {
    if (busy) return;
    setBusy(true);
    const r = lang === "c" ? await traceC(files[0].code, input) : await tracePython(files, input);
    setBusy(false);
    setGot((x) => ({ src, n: (x?.n ?? 0) + 1, steps: (r.steps ?? []).map((s) => ({ ...s, vars: s.vars.map((v) => ({ ...v, value: v.value.replace(/^NaN$/, "?") })) })), finished: !!r.finished, error: r.timedOut ? "অনেক সময় লাগছে। লুপ ছোট করে চেষ্টা করো।" : r.error }));
  };
  const step = fresh ? got.steps[player.i] : undefined;
  const mark: Mark | null = step ? { line: step.line, col: 1, len: 0, text: "", now: true, file: files[0].name } : null;
  return { got, fresh, busy, player, alone, start, step, mark };
}
export type Steps = ReturnType<typeof useSteps>;

export function StepsView({ X, T, outLabel }: { X: Steps; T: StudioText; outLabel: string }) {
  const { got, fresh, busy, player: p, step, start, alone } = X;
  const prev = fresh ? got?.steps[p.i - 1] : undefined;
  const names = useMemo(() => [...new Set((got?.steps ?? []).flatMap((s) => s.vars.map((v) => v.name)))].slice(0, 12), [got]);
  const table = useMemo(
    () => (got?.steps ?? []).map((s, i) => ({ i, line: s.line, vals: names.map((n) => s.vars.find((v) => v.name === n)?.value ?? "") })).filter((r, k, a) => k > 0 && r.vals.join("|") !== a[k - 1].vals.join("|")),
    [got, names],
  );
  const button = (label: string, again = false) => (
    <button type="button" disabled={busy} onClick={() => void start()} className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-60">
      {busy ? <Loader2 className="size-4 animate-spin" /> : again ? <RotateCcw className="size-4" /> : <Play className="size-4" />} {label}
    </button>
  );
  if (!alone) return <p className="p-4 text-sm text-muted-foreground">{T.stepsOne}</p>;
  if (!got || !fresh)
    return (
      <div className="flex flex-col gap-3 p-4 text-sm leading-relaxed">
        <p>{got ? T.stepsOld : T.stepsNote}</p>
        <p className="text-muted-foreground">{T.stepsInput}</p>
        {button(T.stepsStart)}
      </div>
    );
  return (
    <div className="flex flex-col gap-3 p-3">
      {got.error && <pre className="whitespace-pre-wrap rounded-xl bg-danger-soft p-3 text-sm">{got.error}</pre>}
      {step && (
        <>
          <PlayerBar p={p} />
          {!step.vars.length ? (
            <p className="text-sm text-muted-foreground">{T.noVars}</p>
          ) : (
            <table className="w-full font-mono text-sm">
              <caption className="pb-1 text-left font-sans text-xs font-semibold text-muted-foreground">
                {T.vars} · {T.line} {step.line}
              </caption>
              <tbody>
                {step.vars.map((v, i) => {
                  const was = prev?.vars.find((x) => x.name === v.name)?.value;
                  const changed = prev && was !== v.value;
                  return (
                    <tr key={`${v.name}${i}`} className={cn("border-t border-border", changed && "bg-warning-soft")}>
                      <td className="py-1.5 pl-2 pr-3 font-bold">{v.name}</td>
                      <td className="w-full break-all py-1.5 pr-3">
                        {changed && was !== undefined && <span className="mr-1.5 text-muted-foreground line-through">{was}</span>}
                        {v.value}
                      </td>
                      <td className="whitespace-nowrap py-1.5 pr-2 text-right text-xs text-muted-foreground">{v.type}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div>
            <p className="text-xs font-semibold text-muted-foreground">{outLabel}</p>
            <pre className="min-h-8 whitespace-pre-wrap break-words pt-1 font-mono text-[13px]">{step.out || " "}</pre>
          </div>
        </>
      )}
      {table.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-muted-foreground">{T.table}</p>
          <div className="nd-scroll-thin max-h-64 overflow-auto rounded-xl border border-border">
            <table className="w-full min-w-max text-center font-mono text-[13px]">
              <thead className="sticky top-0 bg-card text-xs">
                <tr>
                  <th className="px-3 py-1.5 font-sans text-muted-foreground">{T.line}</th>
                  {names.map((n) => (
                    <th key={n} className="px-3 py-1.5">
                      {n}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.map((r, k) => (
                  <tr key={r.i} tabIndex={0} onClick={() => p.go(r.i)} onKeyDown={(e) => e.key === "Enter" && p.go(r.i)} className={cn("cursor-pointer border-t border-border hover:bg-muted/60", r.i <= p.i && (table[k + 1]?.i ?? Infinity) > p.i && "bg-warning-soft")}>
                    <td className="px-3 py-1 text-muted-foreground">{r.line}</td>
                    {r.vals.map((v, j) => (
                      <td key={j} className={cn("max-w-40 truncate px-3 py-1", v !== (table[k - 1]?.vals[j] ?? "") && "font-bold")}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!got.finished && !got.error && <p className="text-xs text-muted-foreground">{T.stepsLimit}</p>}
      {button(T.stepsAgain, true)}
    </div>
  );
}
