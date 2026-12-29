"use client";

import { Loader2, Pencil, Play } from "@/components/icons";
import { useCallback, useMemo, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { TRACE_PRESETS } from "@/lib/ict/trace-presets";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { traceC, type TraceStep } from "../runner";
import { Bench, label, PlayerBar, Seg, useBench, usePlayer, type Experiment } from "@/components/course-kit/bench";

type S = { preset: string; code: string; input: string; stops: number[] };
const of = (k: string): Partial<S> => ({ preset: k, code: TRACE_PRESETS[k].code, input: TRACE_PRESETS[k].input ?? "", stops: [] });
const program = (body: string) => `#include <stdio.h>\n\nint main() {\n${body}    return 0;\n}\n`;

const EXPERIMENTS: Experiment<S>[] = [
  { title: "লুপ কয়বার ঘোরে", ask: "চালিয়ে নিচের ট্রেস টেবিলে i-এর মান দেখো। লুপ শেষে i কত থাকে, ৫ না ৬? এবার `<=` বদলে `<` করো।", see: "শেষে i হয় ৬, কারণ ৬ হওয়ার পরেই শর্ত মিথ্যা হয়ে লুপ থামে। `<` দিলে ৫ আর যোগ হয় না, যোগফল ১৫-এর জায়গায় ১০।", set: of("sum-loop") },
  { title: "যোগফল কেন ভুল", ask: "১ থেকে ৪-এর যোগফল ১০ হওয়ার কথা। ধাপে ধাপে চালিয়ে ধরো sum কোথায় হারিয়ে যাচ্ছে।", see: "`sum = 0` লুপের **ভেতরে**, তাই প্রতি পাকে আগের যোগ মুছে যায়। লাইনটি লুপের আগে নিলে ঠিক হয়ে যাবে।", set: { preset: "", input: "", stops: [], code: program('    int i, sum;\n    for (i = 1; i <= 4; i++) {\n        sum = 0;\n        sum = sum + i;\n    }\n    printf("%d\\n", sum);\n') } },
  { title: "থামার জায়গা বসাও", ask: "৭ নম্বর লাইনে থামার চিহ্ন দেওয়া আছে। চালালে সেখানে নিজে থামবে। প্রতিবার max কত থাকে?", see: "max শুধু তখনই বদলায় যখন নতুন ঘরের মান আগের max-এর চেয়ে বড়: ১২ → ৪৫ → ৬০। বড় প্রোগ্রামে ভুল খুঁজতে এভাবে মাঝপথে থামিয়ে দেখা হয়।", set: { ...of("array-max"), stops: [7] } },
  { title: "নিজের ইনপুটে", ask: "ইনপুটে ৭ দেওয়া আছে। চালিয়ে দেখো কোন লাইনগুলো বাদ যায়। এবার ৮ দাও।", see: "৭ হলে `if`-এর ভেতরে না ঢুকে `else`-এ যায়, ৮ হলে উল্টো। একই প্রোগ্রাম, কিন্তু ইনপুট ঠিক করে কোন পথে চলবে।", set: { preset: "", input: "7", stops: [], code: program('    int n;\n    scanf("%d", &n);\n    if (n % 2 == 0) {\n        printf("even\\n");\n    } else {\n        printf("odd\\n");\n    }\n') } },
];

/**
 * Programming Logic Lab: runs any C program one line at a time (in the browser). Play at your own
 * speed, stop on chosen lines, jump to any step, and read every variable's history in a trace table.
 */
export function TraceLab({ L, preset: p0 = "sum-loop", code: c0, input: in0 = "" }: { L: IctLabels; preset?: string; code?: string; input?: string }) {
  const T = L.trace;
  const first = p0 in TRACE_PRESETS ? p0 : "sum-loop";
  const bench = useBench<S>({ preset: c0 ? "" : first, code: c0 ?? TRACE_PRESETS[first].code, input: c0 ? in0 : (TRACE_PRESETS[first].input ?? ""), stops: [] });
  const { preset, code, input, stops } = bench.s;
  const set = bench.set;
  const src = `${code}\0${input}`;
  // A finished trace belongs to one program and input; change either and the editor is back.
  const [run, setRun] = useState<{ src: string; at: number; steps: TraceStep[]; finished: boolean } | null>(null);
  const [error, setError] = useState<{ src: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const steps = run?.src === src && !editing ? run.steps : null;

  const trace = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await traceC(code, input);
    setBusy(false);
    if (!r.ok || !r.steps?.length) return setError({ src, text: r.timedOut ? "অনেক সময় লাগছে। লুপ ছোট করে চেষ্টা করো।" : (r.error ?? "চালানো গেল না") });
    setRun((x) => ({ src, at: (x?.at ?? 0) + 1, steps: r.steps!.map((s) => ({ ...s, vars: s.vars.map((v) => ({ ...v, value: v.value.replace(/\bNaN\b/g, "?") })) })), finished: !!r.finished }));
    setEditing(false);
  };

  const all = run?.steps;
  const stopAt = useCallback((i: number) => !!all && stops.includes(all[i]?.line), [all, stops]);
  const p = usePlayer(steps?.length ?? 1, String(run?.at ?? 0), { stopAt });
  const step = steps?.[p.i];
  const prev = steps?.[p.i - 1];
  const lines = code.split("\n");
  const names = useMemo(() => [...new Set((steps ?? []).flatMap((s) => s.vars.map((v) => v.name)))], [steps]);
  // The trace table: only the steps where something changed, as one writes it in the exam.
  const table = useMemo(
    () => (steps ?? []).map((s, i) => ({ i, line: s.line, vals: names.map((n) => s.vars.find((v) => v.name === n)?.value ?? "") })).filter((r, k, a) => k > 0 && r.vals.join("|") !== a[k - 1].vals.join("|")),
    [steps, names],
  );

  return (
    <Bench lab="trace" bench={bench} experiments={EXPERIMENTS} reading={step ? [["ধাপ", p.i + 1], ["লাইন", step.line], ...step.vars.map((v) => [v.name, v.value] as [string, string])] : undefined}>
      <Seg value={preset} options={Object.entries(TRACE_PRESETS).map(([k, v]) => [k, v.label] as const)} onChange={(k) => (setEditing(false), set(of(k)))} />
      {!steps ? (
        <div className="mt-3 flex flex-col gap-2">
          <CodeEditor value={code} onChange={(v) => v !== code && set({ code: v, preset: "" })} lang="c" label="C" minHeight={200} onRun={() => void trace()} />
          {/scanf|getchar|gets/.test(code) && (
            <label className="block">
              <span className={label}>ইনপুট (scanf যা পড়বে)</span>
              <input value={input} onChange={(e) => set({ input: e.target.value })} className="h-11 w-full rounded-2xl border border-border bg-card px-3 font-mono outline-none focus:border-foreground/30" />
            </label>
          )}
          <button type="button" onClick={() => void trace()} disabled={busy} className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.trace}
          </button>
          {error?.src === src && <pre className="whitespace-pre-wrap rounded-2xl bg-danger-soft p-3 text-sm">{error.text}</pre>}
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <PlayerBar p={p} />
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
            <ol className="nd-scroll-thin max-h-[420px] overflow-auto rounded-2xl border border-border bg-card py-2 font-mono text-[13px] leading-6">
              {lines.map((l, k) => {
                const stop = stops.includes(k + 1);
                return (
                  <li key={k} className={cn("flex w-max min-w-full pr-3", step?.line === k + 1 && "bg-warning-soft")}>
                    <button type="button" onClick={() => set({ stops: stop ? stops.filter((x) => x !== k + 1) : [...stops, k + 1] })} aria-pressed={stop} aria-label={`লাইন ${k + 1}-এ থামো`} className="flex w-14 shrink-0 items-center justify-end gap-1.5 pr-3 text-muted-foreground hover:text-foreground">
                      <span className={cn("size-2.5 rounded-full", stop ? "bg-danger" : "bg-transparent")} /> {k + 1}
                    </button>
                    <span className="whitespace-pre">{l || " "}</span>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-col gap-2">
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
                            <td className="break-all py-0.5">
                              {changed && was !== undefined && <span className="text-muted-foreground line-through">{was}</span>} {v.value}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="rounded-2xl bg-ide p-3 text-ide-text">
                <p className="mb-1 text-xs font-semibold text-white/60">{L.output}</p>
                <pre className="min-h-6 whitespace-pre-wrap font-mono text-xs">{step?.out ?? ""}</pre>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            লাইন নম্বরে ট্যাপ করলে লাল বিন্দু বসে, চালালে সেখানে থামবে। ? মানে চলকটিতে এখনো কোনো মান রাখা হয়নি।
            {p.i === steps.length - 1 && ` ${run!.finished ? T.finished : T.cut}।`}
          </p>
          {table.length > 0 && (
            <div>
              <p className={label}>ট্রেস টেবিল: যে ধাপে মান বদলেছে। সারিতে ট্যাপ করলে সেই ধাপে যাবে</p>
              <div className="nd-scroll-thin max-h-72 overflow-auto rounded-2xl border border-border">
                <table className="w-full min-w-max text-center font-mono text-sm">
                  <thead className="sticky top-0 bg-card text-xs">
                    <tr>
                      <th className="px-3 py-1.5 font-sans text-muted-foreground">লাইন</th>
                      {names.map((n) => <th key={n} className="px-3 py-1.5">{n}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {table.map((r, k) => (
                      <tr key={r.i} tabIndex={0} onClick={() => p.go(r.i)} onKeyDown={(e) => e.key === "Enter" && p.go(r.i)} className={cn("cursor-pointer border-t border-border/60 hover:bg-muted/50", r.i > p.i && "text-muted-foreground/50", r.i <= p.i && (table[k + 1]?.i ?? Infinity) > p.i && "bg-warning-soft")}>
                        <td className="px-3 py-1 text-muted-foreground">{r.line}</td>
                        {r.vals.map((v, j) => <td key={j} className={cn("px-3 py-1", v !== (table[k - 1]?.vals[j] ?? "") && "font-bold")}>{v}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <button type="button" onClick={() => setEditing(true)} className="inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
            <Pencil className="size-4" /> {T.edit}
          </button>
        </div>
      )}
    </Bench>
  );
}
