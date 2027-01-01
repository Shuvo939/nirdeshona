"use client";

/*
 * Runs student code in Web Workers (public/vendor/ict/*, built by scripts/ict/build.mjs): C through a real compiler
 * (lib/ict/cc), Python through Pyodide, JavaScript in a sandboxed frame (run-js.ts), SQL through SQLite. Each
 * run gets a time limit; past it the worker is terminated (that is how an infinite loop or a
 * fork-like runaway program is stopped) and a fresh one is made for the next run. Nothing is
 * sent to the server.
 */

import { later } from "@/lib/browser/course-outbox";
import { insideKit, KIT_LIST, KITS } from "@/lib/course-kit/kit";
import type { CodeError } from "@/lib/ict/cc/errors";
import { readPython } from "@/lib/ict/hints";

import { runJs, stopJs } from "./run-js";

export type RunLang = "c" | "python" | "js";
export type CodeFile = { name: string; code: string };
export type RunResult = {
  ok: boolean;
  out: string;
  error?: string;
  /** Where the mistakes are, for marks beside the lines. */
  errors?: CodeError[];
  ms: number;
  timedOut?: boolean;
  stopped?: boolean;
  /** It waits for input: run it again with one more line (and the same `now`, so that it says the same until there). */
  wants?: boolean;
};
/** `ask`: a program that reads past its input stops and waits instead of getting "the end". */
export type RunOptions = { ask?: boolean; now?: number };
export type TraceStep = { line: number; vars: { name: string; type: string; value: string }[]; out: string };

export const LIMITS = { c: 5000, python: 8000, firstLoad: 60000 };

type Pending = { resolve: (r: unknown) => void; onChunk?: (s: string) => void };

class WorkerPool {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  private warming: Promise<boolean> | null = null;
  loaded = false;
  constructor(private url: string) {}
  private get(): Worker {
    if (!this.worker) {
      this.worker = new Worker(this.url);
      this.worker.onmessage = (e: MessageEvent<{ id: number; done?: boolean; chunk?: string; loaded?: boolean; ok?: boolean }>) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        if (e.data.loaded) this.loaded = true;
        if (e.data.chunk !== undefined) p.onChunk?.(e.data.chunk);
        if (e.data.done || (e.data.ok !== undefined && e.data.chunk === undefined && !e.data.loaded)) {
          this.pending.delete(e.data.id);
          p.resolve(e.data);
        }
      };
      this.worker.onerror = (e) => {
        for (const [id, p] of this.pending) {
          p.resolve({ ok: false, out: "", error: e.message || "worker error", ms: 0 });
          this.pending.delete(id);
        }
      };
    }
    return this.worker;
  }
  /** Ends the worker; anything still running resolves as stopped. */
  kill() {
    this.worker?.terminate();
    this.worker = null;
    this.loaded = false;
    this.warming = null;
    for (const [id, p] of this.pending) {
      this.pending.delete(id);
      p.resolve({ ok: false, out: "", stopped: true, ms: 0 });
    }
  }
  /** Brings the language itself here, outside any program's time. */
  warm(): Promise<boolean> {
    if (this.loaded) return Promise.resolve(true);
    return (this.warming ??= this.run<{ ok: boolean }>({ warm: true }, LIMITS.firstLoad).then((r) => {
      this.warming = null;
      return r.ok;
    }));
  }
  run<T>(msg: Record<string, unknown>, timeoutMs: number, onChunk?: (s: string) => void): Promise<T & { timedOut?: boolean }> {
    const id = ++this.seq;
    const w = this.get();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.kill();
        resolve({ ok: false, out: "", timedOut: true, ms: timeoutMs } as unknown as T & { timedOut?: boolean });
      }, timeoutMs);
      this.pending.set(id, {
        onChunk,
        resolve: (r) => {
          clearTimeout(timer);
          resolve(r as T & { timedOut?: boolean });
        },
      });
      w.postMessage({ ...msg, id });
    });
  }
}

const pools: Record<string, WorkerPool> = {};
const pool = (name: "c" | "cc" | "py" | "sql") => (pools[name] ??= new WorkerPool(`/vendor/ict/${name}-worker.js`));

const list = (code: string | CodeFile[], name: string): CodeFile[] => (typeof code === "string" ? [{ name, code }] : code);
const late = (s: number) => `সময়সীমা (${s / 1000} সেকেন্ড) পেরিয়ে গেছে, সম্ভবত অসীম লুপ। লুপের শর্ত আর হালনাগাদ (i++) দেখো।`;
const noLoad = (what: string): RunResult => ({ ok: false, out: "", ms: 0, error: `${what} নামানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।` });

/** One program or a project's files, the main one first. */
export async function runC(code: string | CodeFile[], input: string, onChunk?: (s: string) => void, o: RunOptions = {}): Promise<RunResult> {
  const p = pool("cc");
  if (!(await p.warm())) return noLoad("C কম্পাইলার");
  const r = await p.run<RunResult>({ files: list(code, "main.c"), input, now: Date.now(), ...o }, LIMITS.c, onChunk);
  return r.timedOut ? { ...r, error: late(LIMITS.c) } : r;
}

export async function traceC(code: string, input: string): Promise<{ ok: boolean; steps?: TraceStep[]; finished?: boolean; error?: string; out?: string; timedOut?: boolean }> {
  return pool("c").run({ code, input, mode: "trace", maxSteps: 400 }, 8000);
}

/** The same for Python: what every variable holds before each line. */
export async function tracePython(code: string | CodeFile[], input: string): Promise<{ ok: boolean; steps?: TraceStep[]; finished?: boolean; error?: string; out?: string; timedOut?: boolean }> {
  const p = pool("py");
  if (!(await p.warm())) return { ok: false, error: noLoad("Python").error };
  const files = list(code, "main.py");
  const r = await p.run<{ ok: boolean; steps?: TraceStep[]; finished?: boolean; error?: string; out?: string; timedOut?: boolean }>({ files, input, now: Date.now(), trace: 400 }, LIMITS.python);
  return r.error ? { ...r, error: readPython(r.error, files[0].name).text } : r;
}

export async function runPython(code: string | CodeFile[], input: string, onChunk?: (s: string) => void, o: RunOptions = {}): Promise<RunResult> {
  const p = pool("py");
  if (!(await p.warm())) return noLoad("Python");
  const files = list(code, "main.py");
  const r = await p.run<RunResult>({ files, input, now: Date.now(), ...o }, LIMITS.python, onChunk);
  if (r.timedOut) return { ...r, error: late(LIMITS.python) };
  if (!r.error) return r;
  if (r.error === "TooMuchOutput") return { ...r, error: "আউটপুট ২ লাখ অক্ষর ছাড়িয়ে গেছে, তাই থামানো হলো। লুপটা কি থামে?" };
  const { text, errors } = readPython(r.error, files[0].name);
  return { ...r, error: text, errors };
}

export const run = (lang: RunLang, code: string | CodeFile[], input: string, onChunk?: (s: string) => void, o: RunOptions = {}): Promise<RunResult> =>
  lang === "c" ? runC(code, input, onChunk, o) : lang === "python" ? runPython(code, input, onChunk, o) : runJsFiles(list(code, "main.js"), input, onChunk, o.ask);

/** Files run one after another as one program; a mistake is then said of its own file and line. */
async function runJsFiles(files: CodeFile[], input: string, onChunk?: (s: string) => void, ask?: boolean): Promise<RunResult> {
  const r = await runJs(files.map((f) => f.code).join("\n"), input, onChunk, ask);
  const e = r.errors?.[0];
  if (!e || files.length < 2) return r;
  let line = e.line;
  let k = 0;
  for (; k < files.length - 1; k++) {
    const n = files[k].code.split("\n").length;
    if (line <= n) break;
    line -= n;
  }
  return { ...r, error: `${files[k].name}, ${r.error?.replace(/^লাইন \d+/, `লাইন ${line}`)}`, errors: [{ ...e, line, file: files[k].name }] };
}

/** The language is already here, so the next run starts at once. */
export const langLoaded = (lang: RunLang) => lang === "js" || (pools[lang === "c" ? "cc" : "py"]?.loaded ?? false);

/** The Stop button: ends the running program now (the language then loads again on the next run, from the browser's store). */
export function stopRun(lang: RunLang) {
  if (lang === "js") stopJs();
  else pools[lang === "c" ? "cc" : "py"]?.kill();
}

export type SqlResult = { ok: boolean; error?: string; results?: { sql: string; columns: string[]; rows: unknown[][]; more?: number; changes?: number }[]; schema?: { name: string; count: number; columns: { name: string; type: string; pk: boolean; notnull: boolean }[]; fks: { from: string; table: string; to: string }[] }[]; ms: number; timedOut?: boolean };

/** One SQLite database per lab instance (its own worker), so two labs on a page don't share tables. */
export class SqlSession {
  private p = new WorkerPool("/vendor/ict/sql-worker.js");
  run(sql: string, opts: { reset?: boolean; setup?: string } = {}): Promise<SqlResult> {
    return this.p.run<SqlResult>({ sql, ...opts }, 8000);
  }
  close() {
    this.p.kill();
  }
}

/** Counts a run for the student's dashboard (sent with the other small things; guests are ignored by the server). */
export function noteActivity(activity: "lab" | "run") {
  if (activity === "run") window.dispatchEvent(new Event("nd:ict-run"));
  if (!document.documentElement.dataset.account || document.documentElement.dataset.account !== "in") return;
  const api = KIT_LIST.find((k) => insideKit(k, window.location.pathname))?.api ?? KITS.ict.api;
  later(api, { activity });
}
