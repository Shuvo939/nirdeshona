/*
 * The small part of WASI a compiled C program and the compiler itself need: arguments, standard input and
 * output, files kept in memory. It reaches nothing outside: no network, no storage, no page.
 */
export type MemFile = { data: Uint8Array };
export type Files = Map<string, MemFile>;

export class Exit extends Error {
  constructor(public code: number) {
    super("exit");
  }
}
/** The program reads past the input it was given, and the page wants to ask for more. */
export class NeedInput extends Error {}
/** The input is over and the program reads on and on. */
export class InputOver extends Error {}
/** The program prints without end. */
export class TooMuchOutput extends Error {}

const BADF = 8;
const NOENT = 44;
const NOSYS = 52;
const enc = new TextEncoder();
const dec = new TextDecoder();

export function startWasm(
  module: WebAssembly.Module,
  { args, files, stdin = new Uint8Array(0), ask = false, write, now }: { args: string[]; files: Files; stdin?: Uint8Array; ask?: boolean; write: (b: Uint8Array, fd: number) => void; now: number },
): number {
  const held: { memory?: WebAssembly.Memory } = {};
  let read = 0;
  let dry = 0;
  let next = 5;
  let seed = now >>> 0;
  const dirs: Record<number, string> = { 3: "/", 4: "." };
  const fds = new Map<number, { dir?: string; node?: MemFile; at: number }>([
    [3, { dir: "/", at: 0 }],
    [4, { dir: "/home/", at: 0 }],
  ]);
  const view = () => new DataView(held.memory!.buffer);
  const bytes = () => new Uint8Array(held.memory!.buffer);
  const text = (p: number, n: number) => dec.decode(bytes().slice(p, p + n));
  const full = (fd: number, p: string) => {
    const parts: string[] = [];
    for (const s of (p.startsWith("/") ? p : (fds.get(fd)?.dir ?? "/") + p).split("/")) {
      if (!s || s === ".") continue;
      if (s === "..") parts.pop();
      else parts.push(s);
    }
    return `/${parts.join("/")}`;
  };
  const argv = args.map((a) => enc.encode(`${a}\0`));
  const stat = (p: number, size: number, type: number) => {
    bytes().fill(0, p, p + 64);
    view().setUint8(p + 16, type);
    view().setBigUint64(p + 24, BigInt(1), true);
    view().setBigUint64(p + 32, BigInt(size), true);
    return 0;
  };
  /** Each buffer of a read or write in turn; `each` says how many bytes it took. */
  const vec = (iov: number, n: number, out: number, each: (p: number, len: number) => number) => {
    let total = 0;
    for (let i = 0; i < n; i++) {
      const len = view().getUint32(iov + i * 8 + 4, true);
      const did = each(view().getUint32(iov + i * 8, true), len);
      total += did;
      if (did < len) break;
    }
    view().setUint32(out, total, true);
    return 0;
  };
  const calls: Record<string, (...a: number[]) => number> = {
    args_sizes_get: (c, s) => (view().setUint32(c, argv.length, true), view().setUint32(s, argv.reduce((a, b) => a + b.length, 0), true), 0),
    args_get: (p, b) => {
      argv.forEach((a, i) => {
        view().setUint32(p + i * 4, b, true);
        bytes().set(a, b);
        b += a.length;
      });
      return 0;
    },
    environ_sizes_get: (c, s) => (view().setUint32(c, 0, true), view().setUint32(s, 0, true), 0),
    environ_get: () => 0,
    fd_prestat_get: (fd, p) => {
      if (!dirs[fd]) return BADF;
      view().setUint8(p, 0);
      view().setUint32(p + 4, dirs[fd].length, true);
      return 0;
    },
    fd_prestat_dir_name: (fd, p, n) => (bytes().set(enc.encode(dirs[fd]).slice(0, n), p), 0),
    fd_close: (fd) => (fds.delete(fd) || fd < 3 ? 0 : BADF),
    fd_fdstat_get: (fd, p) => (bytes().fill(0, p, p + 24), view().setUint8(p, fd < 3 ? 2 : 4), 0),
    // The same numbers every time for the same clock, so a program asked for more input can be run again from the start.
    random_get: (p, n) => {
      for (let i = 0; i < n; i++) bytes()[p + i] = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
      return 0;
    },
    proc_exit: (c) => {
      throw new Exit(c);
    },
    fd_write: (fd, iov, n, out) => {
      const f = fds.get(fd);
      if (fd !== 1 && fd !== 2 && !f?.node) return BADF;
      return vec(iov, n, out, (p, len) => {
        const chunk = bytes().slice(p, p + len);
        if (!f?.node) write(chunk, fd);
        else {
          const end = f.at + len;
          if (end > f.node.data.length) {
            const bigger = new Uint8Array(end);
            bigger.set(f.node.data);
            f.node.data = bigger;
          }
          f.node.data.set(chunk, f.at);
          f.at = end;
        }
        return len;
      });
    },
    fd_read: (fd, iov, n, out) => {
      const f = fds.get(fd);
      if (fd !== 0 && !f?.node) return BADF;
      if (fd === 0 && ask && read >= stdin.length) throw new NeedInput();
      if (fd === 0 && read >= stdin.length && ++dry > 2000) throw new InputOver();
      return vec(iov, n, out, (p, len) => {
        const got = f?.node ? f.node.data.subarray(f.at, f.at + len) : stdin.subarray(read, read + len);
        bytes().set(got, p);
        if (f?.node) f.at += got.length;
        else read += got.length;
        return got.length;
      });
    },
    path_open: (fd, _look, p, n, oflags, ..._rest) => {
      const [, , flags, out] = _rest;
      const q = full(fd, text(p, n));
      if (!files.has(q) && !(oflags & 1)) return NOENT;
      if (!files.has(q) || oflags & 8) files.set(q, { data: new Uint8Array(0) });
      const node = files.get(q)!;
      fds.set(next, { node, at: flags & 1 ? node.data.length : 0 });
      view().setUint32(out, next++, true);
      return 0;
    },
    path_unlink_file: (fd, p, n) => (files.delete(full(fd, text(p, n))) ? 0 : NOENT),
    fd_filestat_get: (fd, p) => {
      if (fd < 3) return stat(p, 0, 2);
      const f = fds.get(fd);
      return f ? stat(p, f.node?.data.length ?? 0, f.node ? 4 : 3) : BADF;
    },
    path_filestat_get: (fd, _look, p, n, out) => {
      const q = full(fd, text(p, n));
      const f = files.get(q);
      if (f) return stat(out, f.data.length, 4);
      return q === "/" || [...files.keys()].some((k) => k.startsWith(`${q}/`)) ? stat(out, 0, 3) : NOENT;
    },
  };
  const big = {
    clock_time_get: (_id: number, _precision: bigint, t: number) => (view().setBigUint64(t, BigInt(Math.round(now)) * BigInt(1_000_000), true), 0),
    fd_seek: (fd: number, off: bigint, whence: number, out: number) => {
      const f = fds.get(fd);
      if (!f?.node) return BADF;
      f.at = Math.max(0, Number(off) + (whence === 1 ? f.at : whence === 2 ? f.node.data.length : 0));
      view().setBigUint64(out, BigInt(f.at), true);
      return 0;
    },
  };
  const all = { ...calls, ...big } as Record<string, (...a: never[]) => number>;
  const wanted = Object.fromEntries(WebAssembly.Module.imports(module).map((i) => [i.name, all[i.name] ?? (() => NOSYS)]));
  const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wanted });
  const memory = (held.memory = instance.exports.memory as WebAssembly.Memory);
  try {
    (instance.exports._start as () => void)();
    return 0;
  } catch (e) {
    if (e instanceof Exit) return e.code;
    // The library does not notice that memory ran out; the next write then fails with another reason.
    if (full64(memory) && /out of bounds/.test(String(e))) throw new Error("memory limit");
    throw e;
  }
}

/** Within a page of the most it may have. */
function full64(m: WebAssembly.Memory): boolean {
  try {
    return m.grow(16) < 0;
  } catch {
    return true;
  }
}

/** The program's memory may not grow past `pages` (64 KB each): its own limit is written into the file. */
export function limitMemory(wasm: Uint8Array, pages: number): Uint8Array {
  const leb = (at: number): [number, number] => {
    let v = 0;
    let shift = 0;
    for (;;) {
      const b = wasm[at++];
      v |= (b & 127) << shift;
      if (b < 128) return [v >>> 0, at];
      shift += 7;
    }
  };
  const out = (v: number) => {
    const b: number[] = [];
    do {
      b.push((v & 127) | (v > 127 ? 128 : 0));
      v >>>= 7;
    } while (v);
    return b;
  };
  let at = 8;
  while (at < wasm.length) {
    const id = wasm[at];
    const [size, body] = leb(at + 1);
    if (id === 5) {
      const [min] = leb(body + 2);
      const section = [1, 1, ...out(min), ...out(Math.max(min, pages))];
      const head = [5, ...out(section.length), ...section];
      const made = new Uint8Array(at + head.length + wasm.length - body - size);
      made.set(wasm.subarray(0, at));
      made.set(head, at);
      made.set(wasm.subarray(body + size), at + head.length);
      return made;
    }
    at = body + size;
  }
  return wasm;
}
