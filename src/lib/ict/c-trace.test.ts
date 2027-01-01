import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

import { beforeAll, describe, expect, it } from "vitest";

import { codeOf, inputOf, samplesOf } from "./samples-file";
import { TRACE_PRESETS } from "./trace-presets";

/* Stepping line by line is the old interpreter's work (programs themselves run in the compiler, c-run.test.ts). */
const FILE = "public/vendor/ict/c-worker.js";
let script: vm.Script;
beforeAll(() => {
  try {
    execFileSync(process.execPath, ["scripts/ict/build.mjs"], { stdio: "ignore" });
  } catch (e) {
    if (!existsSync(FILE)) throw e;
  }
  script = new vm.Script(readFileSync(FILE, "utf8"));
}, 60_000);

type Traced = { ok: boolean; out: string; error?: string; steps?: { line: number; vars: { name: string; value: string }[] }[]; finished?: boolean };
function trace(code: string, input = ""): Traced {
  const got: Traced[] = [];
  const self: { postMessage: (m: Traced & { done?: boolean }) => void } = { postMessage: (m) => m.done && got.push(m) };
  const ctx = vm.createContext({ self, performance, console, msg: { id: 1, code, input, mode: "trace", maxSteps: 400 } });
  script.runInContext(ctx);
  vm.runInContext("self.onmessage({ data: msg })", ctx, { timeout: 5000 });
  return got[0];
}

describe("stepping through C", () => {
  it.each(Object.entries(TRACE_PRESETS))("%s", (_k, p) => {
    const r = trace(p.code, p.input);
    expect(r.error ?? "").toBe("");
    expect(r.finished).toBe(true);
    expect(r.steps!.length).toBeGreaterThan(3);
  });
  it("the sample programs: stepped, or said plainly that they can only be run", () => {
    const only = samplesOf("c").filter((x) => codeOf(x).length === 1).flatMap((x) => {
      const e = trace(codeOf(x)[0].code, inputOf(x)).error;
      return e && !/(goto|struct) থাকলে/.test(e) ? [`${x.titleEn}: ${e}`] : [];
    });
    expect(only).toEqual([]);
  });
  it("says when a program can only be run", () => {
    expect(trace("struct a { int x; };\nint main() { return 0; }").error).toContain("চালাও");
  });
});
