"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { hintsC } from "@/lib/ict/hints";
import { changedLines, findKnobs } from "@/lib/ict/tune";

import type { Typed } from "./ask-line";
import type { Mark } from "./code-editor";
import { langLoaded, noteActivity, run as runIn, stopRun, type CodeFile, type RunLang, type RunResult } from "./runner";

type Run = { at: number; out: string; error?: string; ok: boolean; timedOut?: boolean; ms: number; input: string; code: string };
/** One program run many times: with other inputs, or with other values of one knob. */
type Batch = { from: "in" | "tune"; head: string; rows: { label: string; out: string; ok: boolean }[] };

/**
 * A program and everything about running it: the output, the line it waits for, the marks beside the lines, the last runs.
 * The code itself belongs to whoever uses this (a lesson's runner, the studio); `files` are the rest of its project.
 */
export function useProgram({
  lang,
  L,
  code,
  setCode,
  input,
  setInput,
  files,
  onResult,
  onRun,
}: {
  lang: RunLang;
  L: IctLabels;
  code: string;
  setCode: (v: string) => void;
  input: string;
  setInput: (v: string) => void;
  /** The whole program for this code, the main file first; without it the code is all there is. */
  files?: (code: string) => CodeFile[];
  onResult?: (r: RunResult) => void;
  /** A run the learner asked for begins. */
  onRun?: () => void;
}) {
  const [out, setOut] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  /** What was typed while the program waited, and where in the output. */
  const [typed, setTyped] = useState<Typed>({ now: 0, lines: [] });
  const [panel, setPanel] = useState<string>("out");
  const [runs, setRuns] = useState<Run[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const [ran, setRan] = useState<string | null>(null);
  const [more, setMore] = useState<string[]>([]);
  const [batch, setBatch] = useState<Batch | null>(null);
  const knobs = useMemo(() => (lang === "js" ? [] : findKnobs(code, lang)), [code, lang]);
  const whole = files ? JSON.stringify(files(code)) : code;

  const run = useCallback(
    async (live = false, again?: Typed & { over?: boolean }) => {
      if (busy) return;
      const session = again ?? { now: Date.now(), lines: [] };
      setTyped({ now: session.now, lines: session.lines });
      setBusy(true);
      // A run started by turning a value keeps the last output in place until the new one is there.
      if (!live) {
        if (!again) {
          setOut("");
          setResult(null);
        }
        setPanel("out");
        setLoading(!langLoaded(lang));
        onRun?.();
      }
      let text = "";
      const r = await runIn(
        lang,
        files ? files(code) : code,
        input + session.lines.map((x) => `${x.text}\n`).join(""),
        (s) => {
          text += s;
          setLoading(false);
          if (!live && !again) setOut(text);
        },
        // With an empty input box a program that reads stops and asks, as in a real terminal.
        { ask: !live && !input.trim() && !again?.over, now: session.now },
      );
      setLoading(false);
      if (r.stopped) r.error = L.stop;
      const all = r.out || text;
      setBefore(ran === null ? null : out);
      setRan(`${whole}\0${input}`);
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
    [busy, code, files, input, lang, onResult, onRun, L.stop, out, ran, whole],
  );

  // While the values are open, a change runs the program again by itself (Python only once it is loaded).
  const auto = panel === "tune" && !busy && ran !== `${whole}\0${input}` && (lang === "c" || ran !== null);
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
      const r = await runIn(lang, files ? files(x.code) : x.code, x.input);
      setLoading(false);
      if (r.stopped) break;
      rows.push({ label: x.label, out: [r.out.trimEnd(), r.error].filter(Boolean).join("\n"), ok: r.ok });
      setBatch({ from, head, rows: [...rows] });
    }
    setBusy(false);
    noteActivity("run");
  };
  /** Empties the output and everything said about the last run. */
  const clear = () => {
    setOut("");
    setResult(null);
    setBefore(null);
    setRan(null);
    setBatch(null);
    setMarks([]);
  };
  /** An earlier run's output, looked at again. */
  const showRun = (r: Run) => {
    setOut(r.out);
    setTyped({ now: 0, lines: [] });
    setResult({ ok: r.ok, out: r.out, error: r.error, ms: r.ms, timedOut: r.timedOut });
    setPanel("out");
  };
  const status: "ok" | "error" | "timeout" | null = result && !result.wants ? (result.timedOut ? "timeout" : result.ok ? "ok" : "error") : null;
  const changed = before && out && result && before !== out ? changedLines(before, out) : null;
  return { lang, code, setCode, input, setInput, out, result, busy, loading, marks, typed, panel, setPanel, runs, showRun, ran, more, setMore, batch, setBatch, knobs, run, runMany, clear, status, changed, stop: () => stopRun(lang) };
}
export type Program = ReturnType<typeof useProgram>;
