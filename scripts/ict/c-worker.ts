/*
 * Runs a student's C program in a Web Worker (bundled by scripts/ict/build.mjs into
 * public/vendor/ict/c-worker.js). Nothing leaves the browser. The page kills this worker when
 * a run takes too long (infinite loop), so the worker itself never needs a timer.
 */
// @ts-expect-error JSCPP has no types
import JSCPP from "JSCPP";

import { decodeOutput, encodeInput, encodeSource, friendlyError, lintC } from "../../src/lib/ict/c-source";

type Msg = { id: number; code: string; input: string; mode: "run" | "trace"; maxSteps?: number };

const MAX_OUT = 64 * 1024;

self.onmessage = (e: MessageEvent<Msg>) => {
  const { id, code, input, mode } = e.data;
  const started = performance.now();
  let out = "";
  const write = (s: string) => {
    if (out.length < MAX_OUT) out += s;
    if (mode === "run") (self as unknown as Worker).postMessage({ id, chunk: decodeOutput(s) });
  };
  const stop = lintC(code);
  if (stop) {
    (self as unknown as Worker).postMessage({ id, done: true, ok: false, out: "", error: stop, ms: performance.now() - started });
    return;
  }
  try {
    if (mode === "trace") {
      const d = JSCPP.run(encodeSource(code), encodeInput(input), { debug: true, stdio: { write } });
      const steps: { line: number; vars: { name: string; type: string; value: string }[]; out: string }[] = [];
      let last = -1;
      let n = 0;
      const max = e.data.maxSteps ?? 2000;
      let done: unknown = false;
      while (!(done = d.next()) && n < max * 20) {
        n++;
        const node = d.nextNode();
        const line = node?.sLine ?? -1;
        if (line !== last && line > 0) {
          last = line;
          const vars = (d.variable() as { name: string; type?: string; value?: string }[])
            .filter((v) => v.type !== undefined)
            .map((v) => ({ name: v.name, type: String(v.type), value: decodeOutput(String(v.value)) }));
          steps.push({ line, vars, out: decodeOutput(out) });
          if (steps.length >= max) break;
        }
      }
      (self as unknown as Worker).postMessage({ id, done: true, ok: true, steps, finished: !!done, out: decodeOutput(out), ms: performance.now() - started });
      return;
    }
    const exit = JSCPP.run(encodeSource(code), encodeInput(input), { stdio: { write }, unsigned_overflow: "warn" });
    (self as unknown as Worker).postMessage({ id, done: true, ok: true, out: decodeOutput(out), exit: typeof exit === "number" ? exit : 0, ms: performance.now() - started });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, done: true, ok: false, out: decodeOutput(out), error: friendlyError(err instanceof Error ? err.message : String(err)), ms: performance.now() - started });
  }
};
