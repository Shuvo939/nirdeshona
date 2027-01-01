/*
 * Compiles and runs a learner's C in a Web Worker (bundled by scripts/ict/build.mjs into public/vendor/ict/cc-worker.js).
 * The page ends this worker when a run takes too long, so it needs no timer. The program sees only its own memory,
 * the input it was given and its own small files.
 */
import { makeC, type CFile } from "../../src/lib/ict/cc/cc";
// @ts-expect-error read as text by the build
import rt from "./xcc/rt.c";
import usr from "./xcc/usr.json";

type Msg = { id: number; warm?: boolean; files: CFile[]; input: string; ask?: boolean; now?: number };
const page = self as unknown as Worker;

let made: Promise<ReturnType<typeof makeC>> | null = null;
const compiler = () =>
  (made ??= WebAssembly.compileStreaming(fetch("/vendor/ict/cc.wasm"))
    .catch(async () => WebAssembly.compile(await (await fetch("/vendor/ict/cc.wasm")).arrayBuffer()))
    .then((m) => makeC(m, usr as never, rt as string))
    .catch((e) => {
      made = null;
      throw e;
    }));

self.onmessage = async (e: MessageEvent<Msg>) => {
  const { id, warm, files, input, ask, now } = e.data;
  const started = performance.now();
  try {
    const run = await compiler();
    page.postMessage({ id, loaded: true });
    if (warm) return page.postMessage({ id, done: true, ok: true });
    // Prints are gathered a little: one message for each would drown the page.
    let held = "";
    let at = performance.now();
    const flush = () => {
      if (held) page.postMessage({ id, chunk: held });
      held = "";
      at = performance.now();
    };
    const r = run(files, input, { ask, now, onOut: (s) => ((held += s), (held.length > 2000 || performance.now() - at > 40) && flush()) });
    flush();
    page.postMessage({ id, done: true, ...r, ms: performance.now() - started });
  } catch (err) {
    page.postMessage({ id, done: true, ok: false, out: "", error: `কম্পাইলার নামানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো। (${err instanceof Error ? err.message : err})`, ms: performance.now() - started });
  }
};
