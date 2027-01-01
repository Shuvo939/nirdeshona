/*
 * Real C in the browser: the xcc compiler (scripts/ict/xcc) turns the learner's files into WebAssembly, which then runs here.
 * Only the worker (scripts/ict/cc-worker.ts) and the tests use this; nothing goes to a server.
 */
import { readErrors, stoppedWhy, type CodeError } from "./errors";
import { readyC } from "./source";
import { InputOver, limitMemory, NeedInput, startWasm, TooMuchOutput, type Files } from "./wasi";

export type CFile = { name: string; code: string };
export type CResult = { ok: boolean; out: string; error?: string; errors?: CodeError[]; exit?: number; /** It waits for more input. */ wants?: boolean; /** Milliseconds for compiling alone. */ compiled?: number };

const MAX_OUT = 200_000;
const PAGES = 1024; // 64 MB
const enc = new TextEncoder();

const CONIO = "int getch(void);\nint getche(void);\nvoid clrscr(void);\n";
const STRING = "char *strrev(char *s); char *strupr(char *s); char *strlwr(char *s); int stricmp(const char *a, const char *b); int strcmpi(const char *a, const char *b);\n";

/** The compiler with its headers and libraries; made once, then used for every run. */
export function makeC(compiler: WebAssembly.Module, usr: Record<string, string | { b64: string }>, rt: string) {
  const base: Files = new Map();
  for (const [path, v] of Object.entries(usr)) base.set(path, { data: typeof v === "string" ? enc.encode(v) : Uint8Array.from(atob(v.b64), (c) => c.charCodeAt(0)) });
  const add = (path: string, text: string) => base.set(path, { data: enc.encode(`${typeof usr[path] === "string" ? usr[path] : ""}\n${text}`) });
  add("/usr/include/conio.h", CONIO);
  add("/usr/include/string.h", STRING);
  add("/usr/include/stdio.h", "char *gets(char *s);\n");

  const compile = (args: string[], files: Files) => {
    let log = "";
    const d = new TextDecoder();
    const code = startWasm(compiler, { args: ["/usr/bin/cc", "-I/usr/include", "-L/usr/lib", ...args], files, now: 1, write: (b) => (log += d.decode(b, { stream: true })) });
    return { code, log };
  };
  {
    const files: Files = new Map(base).set("/home/rt.c", { data: enc.encode(rt) });
    const r = compile(["-c", "-o", "/home/rt.o", "/home/rt.c"], files);
    const made = files.get("/home/rt.o");
    if (r.code || !made) throw new Error(`rt.c: ${r.log}`);
    base.set("/usr/lib/rt.o", made);
  }

  return function run(sources: CFile[], input: string, { ask = false, now = Date.now(), onOut }: { ask?: boolean; now?: number; onOut?: (s: string) => void } = {}): CResult {
    const files: Files = new Map();
    for (const [k, v] of base) files.set(k, { data: v.data });
    const ready = sources.map((f) => ({ name: f.name.replace(/[^\w.\-]/g, "_"), code: readyC(f.code) }));
    for (const f of ready) files.set(`/home/${f.name}`, { data: enc.encode(f.code) });
    const t = performance.now();
    let built: { code: number; log: string };
    const units = ready.filter((f) => f.name.endsWith(".c"));
    try {
      built = compile(["-o", "/home/a.wasm", ...units.map((f) => `/home/${f.name}`), "/usr/lib/rt.o"], files);
    } catch (e) {
      return { ok: false, out: "", error: `কম্পাইলার এই কোডে থেমে গেছে। (${e instanceof Error ? e.message : e})` };
    }
    const bin = files.get("/home/a.wasm")?.data;
    if (built.code || !bin?.length) {
      const first = built.log.match(/\/home\/([\w.\-]+)\(\d+\)/)?.[1];
      const src = ready.find((f) => f.name === first) ?? units[0];
      const { errors, text } = readErrors(built.log, src?.code ?? "");
      return { ok: false, out: "", errors: errors.map((e) => ({ ...e, file: src?.name })), error: units.length > 1 && first ? `${first}\n${text}` : text, compiled: performance.now() - t };
    }
    const compiled = performance.now() - t;
    let out = "";
    let size = 0;
    const d = new TextDecoder();
    const write = (b: Uint8Array) => {
      const s = d.decode(b, { stream: true });
      size += s.length;
      if (size > MAX_OUT) throw new TooMuchOutput();
      out += s;
      onOut?.(s);
    };
    // The program sees only its own folder's files, not the compiler's.
    const own: Files = new Map([...files].filter(([k]) => k.startsWith("/home/") && k !== "/home/a.wasm"));
    try {
      const exit = startWasm(new WebAssembly.Module(limitMemory(bin, PAGES) as Uint8Array<ArrayBuffer>), { args: ["main"], files: own, stdin: enc.encode(input), ask, now, write });
      return { ok: true, out, exit, compiled };
    } catch (e) {
      if (e instanceof NeedInput) return { ok: true, out, wants: true, compiled };
      if (e instanceof InputOver) return { ok: false, out, compiled, error: "ইনপুট শেষ, কিন্তু প্রোগ্রাম আরও পড়তে চাইছে। ইনপুট ঘরে আরও মান দাও, বা লুপের শর্ত দেখো।" };
      if (e instanceof TooMuchOutput) return { ok: false, out, compiled, error: "আউটপুট ২ লাখ অক্ষর ছাড়িয়ে গেছে, তাই থামানো হলো। লুপটা কি থামে?" };
      return { ok: false, out, compiled, error: stoppedWhy(e instanceof Error ? e.message : String(e)) };
    }
  };
}
