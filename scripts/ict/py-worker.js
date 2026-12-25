/*
 * Runs a student's Python program with Pyodide in a Web Worker. Pyodide is served from our own
 * site (/vendor/pyodide, copied by scripts/ict/build.mjs). input() reads the lines the student
 * typed; nothing is sent anywhere. The page kills the worker on a timeout.
 */
let py = null;
async function ready() {
  if (py) return py;
  importScripts("/vendor/pyodide/pyodide.js");
  // eslint-disable-next-line no-undef
  py = await loadPyodide({ indexURL: "/vendor/pyodide/" });
  return py;
}
self.onmessage = async (e) => {
  const { id, code, input } = e.data;
  const started = performance.now();
  let out = "";
  try {
    const p = await ready();
    self.postMessage({ id, loaded: true });
    const lines = String(input ?? "").split("\n");
    let k = 0;
    p.setStdin({ stdin: () => (k < lines.length ? lines[k++] : null), autoEOF: true });
    const push = (s) => {
      if (out.length < 65536) out += s + "\n";
      self.postMessage({ id, chunk: s + "\n" });
    };
    p.setStdout({ batched: push });
    p.setStderr({ batched: push });
    // A fresh namespace per run, so one run can't see another's variables.
    const ns = p.globals.get("dict")();
    await p.runPythonAsync(code, { globals: ns });
    ns.destroy();
    self.postMessage({ id, done: true, ok: true, out, ms: performance.now() - started });
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    // Keep the student's part of the traceback.
    const tail = msg.includes('File "<exec>"') ? msg.slice(msg.indexOf('File "<exec>"')) : msg;
    self.postMessage({ id, done: true, ok: false, out, error: tail.replace(/<exec>/g, "main.py"), ms: performance.now() - started });
  }
};
