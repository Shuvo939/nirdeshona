"use client";

/*
 * Runs student code in Web Workers (public/vendor/ict/*, built by scripts/ict/build.mjs). Each
 * run gets a time limit; past it the worker is terminated (that is how an infinite loop or a
 * fork-like runaway program is stopped) and a fresh one is made for the next run. Nothing is
 * sent to the server.
 */

import { insideKit, KIT_LIST, KITS } from "@/lib/course-kit/kit";

export type RunResult = { ok: boolean; out: string; error?: string; ms: number; timedOut?: boolean };
export type TraceStep = { line: number; vars: { name: string; type: string; value: string }[]; out: string };

export const LIMITS = { c: 4000, python: 8000, pythonFirstLoad: 60000 };

type Pending = { resolve: (r: unknown) => void; onChunk?: (s: string) => void };

class WorkerPool {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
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
    for (const [id, p] of this.pending) {
      this.pending.delete(id);
      p.resolve({ ok: false, out: "", stopped: true, ms: 0 });
    }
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
const pool = (name: "c" | "py" | "sql") => (pools[name] ??= new WorkerPool(`/vendor/ict/${name}-worker.js`));

export async function runC(code: string, input: string, onChunk?: (s: string) => void): Promise<RunResult> {
  const r = await pool("c").run<RunResult>({ code, input, mode: "run" }, LIMITS.c, onChunk);
  return r.timedOut ? { ...r, error: `সময়সীমা (${LIMITS.c / 1000} সেকেন্ড) পেরিয়ে গেছে — সম্ভবত অসীম লুপ। লুপের শর্ত আর হালনাগাদ (i++) দেখো।` } : r;
}

export async function traceC(code: string, input: string): Promise<{ ok: boolean; steps?: TraceStep[]; finished?: boolean; error?: string; out?: string; timedOut?: boolean }> {
  return pool("c").run({ code, input, mode: "trace", maxSteps: 400 }, 8000);
}

export async function runPython(code: string, input: string, onChunk?: (s: string) => void): Promise<RunResult> {
  const p = pool("py");
  const first = !p.loaded;
  const r = await p.run<RunResult>({ code, input }, first ? LIMITS.pythonFirstLoad : LIMITS.python, onChunk);
  return r.timedOut ? { ...r, error: first ? "Python চালু হতে বেশি সময় লাগছে — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো।" : `সময়সীমা (${LIMITS.python / 1000} সেকেন্ড) পেরিয়ে গেছে — সম্ভবত অসীম লুপ।` } : r;
}

export const pythonLoaded = () => pools.py?.loaded ?? false;

/** The Stop button: ends the running program now (Python then loads again on the next run). */
export function stopRun(lang: "c" | "python") {
  pools[lang === "c" ? "c" : "py"]?.kill();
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

/** Counts a run for the student's dashboard (fire-and-forget; guests are ignored by the server). */
export function noteActivity(activity: "lab" | "run") {
  if (activity === "run") window.dispatchEvent(new Event("nd:ict-run"));
  if (!document.documentElement.dataset.account || document.documentElement.dataset.account !== "in") return;
  const api = KIT_LIST.find((k) => insideKit(k, window.location.pathname))?.api ?? KITS.ict.api;
  void fetch(`${api}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ activity }), keepalive: true }).catch(() => {});
}
