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
  seal();
  return py;
}
/*
 * Python here can reach JavaScript ("from js import fetch"), and a program may be somebody else's, opened from a link.
 * So once Python stands, everything that could talk to the site or keep something on the device is taken away for good.
 */
function seal() {
  const gone = ["fetch", "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport", "EventSource", "importScripts", "Worker", "SharedWorker", "BroadcastChannel", "indexedDB", "caches", "cookieStore", "navigator", "Notification", "RTCPeerConnection"];
  for (const name of gone) {
    for (let o = self; o; o = Object.getPrototypeOf(o)) {
      if (!Object.prototype.hasOwnProperty.call(o, name)) continue;
      try {
        Object.defineProperty(o, name, { value: undefined, writable: false, configurable: false });
      } catch {
        try {
          delete o[name];
        } catch {}
      }
    }
    if (self[name] !== undefined) throw new Error("not sealed: " + name);
  }
}
/* One line at a time: what every variable of the program holds before each line, and what is printed by then. */
const TRACE = `
import sys, io, types, json
def _nd_trace(src, name, most):
    steps = []
    out = io.StringIO()
    class Over(BaseException): pass
    def show(v):
        try: s = repr(v)
        except Exception: s = "?"
        return s if len(s) <= 80 else s[:77] + "..."
    def look(names):
        return [{"name": k, "type": type(v).__name__, "value": show(v)} for k, v in list(names.items()) if not k.startswith("__") and not isinstance(v, (types.ModuleType, types.FunctionType, type))][:30]
    def tell(frame, event, arg):
        if frame.f_code.co_filename != name: return None
        if event == "line":
            if len(steps) >= most: raise Over()
            steps.append({"line": frame.f_lineno, "vars": look(frame.f_locals), "out": out.getvalue()})
        return tell
    ns = {"__name__": "__main__"}
    error = None
    finished = True
    was = sys.stdout
    sys.stdout = out
    try:
        code = compile(src, name, "exec")
        sys.settrace(tell)
        try: exec(code, ns)
        finally: sys.settrace(None)
    except Over: finished = False
    except SystemExit: pass
    except BaseException as e:
        import traceback
        error = "".join(traceback.format_exception(type(e), e, e.__traceback__))
    finally: sys.stdout = was
    if steps and finished: steps.append({"line": steps[-1]["line"], "vars": look(ns), "out": out.getvalue()})
    return json.dumps({"steps": steps, "finished": finished and not error, "error": error, "out": out.getvalue()})
`;
let kept = [];
self.onmessage = async (e) => {
  const { id, warm, files, input, ask, now, trace } = e.data;
  const started = performance.now();
  let out = "";
  let wants = false;
  let main = "main.py";
  try {
    const p = await ready();
    self.postMessage({ id, loaded: true });
    if (warm) return self.postMessage({ id, done: true, ok: true });
    const lines = input ? String(input).replace(/\n$/, "").split("\n") : [];
    let k = 0;
    p.setStdin({
      stdin: () => {
        if (k < lines.length) return lines[k++];
        if (ask) wants = true;
        return undefined;
      },
      autoEOF: true,
    });
    // What a program stopped half way had not yet printed must not come out in this one.
    p.setStdout({ write: (b) => b.length });
    p.setStderr({ write: (b) => b.length });
    for (let i = 0; i < 2; i++) try { p.runPython("import sys; sys.stdout.flush(); sys.stderr.flush()"); break; } catch {}
    const dec = new TextDecoder();
    let held = "";
    let at = performance.now();
    const flush = () => {
      if (held) self.postMessage({ id, chunk: held });
      held = "";
      at = performance.now();
    };
    const write = (buf) => {
      const s = dec.decode(buf, { stream: true });
      // Once it waits for input, what it prints about that (its own error) is not part of the output.
      if (!wants) {
        if (out.length > 200000) throw new Error("TooMuchOutput");
        out += s;
        held += s;
        if (held.length > 2000 || performance.now() - at > 40) flush();
      }
      return buf.length;
    };
    p.setStdout({ write });
    p.setStderr({ write });
    // The project's other files can be imported; those of the last run are gone.
    for (const f of kept) try { p.FS.unlink(f); } catch {}
    kept = files.slice(1).map((f) => f.name);
    for (const f of files.slice(1)) p.FS.writeFile(f.name, f.code);
    main = files[0].name;
    p.runPython(
      "import sys, random\nfor n in " + JSON.stringify(kept.map((f) => f.replace(/\.py$/, ""))) + ":\n    sys.modules.pop(n, None)\nimport importlib\nimportlib.invalidate_caches()\nrandom.seed(" + Number(now || 0) + ")",
    );
    if (trace) {
      p.runPython(TRACE);
      const f = p.globals.get("_nd_trace");
      const r = JSON.parse(f(files[0].code, main, trace));
      f.destroy();
      if (r.error) r.error = r.error.slice(Math.max(0, r.error.lastIndexOf('File "' + main + '"')));
      return self.postMessage({ id, done: true, ...r, ok: !!r.steps.length });
    }
    // A fresh namespace per run, so one run can't see another's variables.
    const ns = p.globals.get("dict")();
    ns.set("__name__", "__main__");
    try {
      await p.runPythonAsync(files[0].code, { globals: ns, filename: main });
    } finally {
      ns.destroy();
      try {
        p.runPython("import sys; sys.stdout.flush()");
      } catch {}
      flush();
    }
    self.postMessage({ id, done: true, ok: true, out, ms: performance.now() - started });
  } catch (err) {
    if (wants) return self.postMessage({ id, done: true, ok: true, wants: true, out, ms: performance.now() - started });
    const msg = String(err && err.message ? err.message : err);
    // Keep the student's part of the traceback.
    const spot = 'File "' + main + '"';
    const tail = msg.includes(spot) ? msg.slice(msg.indexOf(spot)) : msg;
    const long = msg.includes("TooMuchOutput");
    self.postMessage({ id, done: true, ok: false, out, error: long ? "TooMuchOutput" : tail, ms: performance.now() - started });
  }
};
