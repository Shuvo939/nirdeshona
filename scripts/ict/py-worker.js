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
let kept = [];
self.onmessage = async (e) => {
  const { id, warm, files, input, ask, now } = e.data;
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
