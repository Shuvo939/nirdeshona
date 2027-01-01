import { readFileSync } from "node:fs";
import { MessageChannel, receiveMessageOnPort, Worker, type MessagePort } from "node:worker_threads";

import { buildSync } from "esbuild";
import { afterAll, describe, expect, it } from "vitest";

import { CHAPTERS } from "./content";
import { CHALLENGES } from "./content/challenges";
import { sameOutput } from "./output";
import { codeOf, inputOf, samplesOf } from "./samples-file";

/*
 * Every C program the course shows runs in the real worker file the browser loads: code blocks,
 * "what does it print" questions (the output must be the stored answer) and the programs in model
 * answers. A program that is meant to fail says so in its caption ("ইচ্ছা করে").
 */
/* The compiler runs in a thread of its own, as in the browser: a program without an end is stopped from outside. */
const script = buildSync({
  stdin: {
    contents: `import { makeC } from "./src/lib/ict/cc/cc"; import { readFileSync } from "node:fs"; import { workerData } from "node:worker_threads";
      const run = makeC(new WebAssembly.Module(readFileSync("scripts/ict/xcc/cc.wasm")), JSON.parse(readFileSync("scripts/ict/xcc/usr.json", "utf8")), readFileSync("scripts/ict/xcc/rt.c", "utf8"));
      const { flag, port } = workerData; const done = (m) => { port.postMessage(m); Atomics.store(flag, 0, 1); Atomics.notify(flag, 0); };
      port.on("message", ({ code, input }) => done(run(typeof code === "string" ? [{ name: "main.c", code }] : code, input))); done({});`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
}).outputFiles[0].text;
type Result = { ok: boolean; out: string; error?: string };
let thread: { worker: Worker; port: MessagePort; flag: Int32Array } | null = null;
function wait(ms: number): Result | null {
  const t = thread!;
  const done = Atomics.wait(t.flag, 0, 0, ms) !== "timed-out";
  Atomics.store(t.flag, 0, 0);
  return done ? (receiveMessageOnPort(t.port)!.message as Result) : null;
}
function run(code: string | { name: string; code: string }[], input = ""): Result {
  if (!thread) {
    const { port1, port2 } = new MessageChannel();
    const flag = new Int32Array(new SharedArrayBuffer(4));
    thread = { worker: new Worker(script, { eval: true, workerData: { flag, port: port2 }, transferList: [port2] }), port: port1, flag };
    wait(20_000);
  }
  thread.port.postMessage({ code, input });
  const r = wait(3000);
  if (r) return r;
  void thread.worker.terminate();
  thread = null;
  return { ok: false, out: "", error: "timeout" };
}
afterAll(() => void thread?.worker.terminate());
const main = (body: string, head = "") => `#include <stdio.h>\n${head}\nint main() {\n${body}\nreturn 0;\n}\n`;
const tidy = (s: string) => s.split("\n").map((l) => l.trimEnd()).join("\n").trim();

describe("the C worker", () => {
  it("follows C in the small things", () => {
    expect(run(main('printf("%d %d", -7 / 2, -7 % 2);')).out).toBe("-3 -1");
    expect(run(main('int a[4] = {1}; int i; for (i = 0; i < 4; i++) printf("%d ", a[i]);')).out).toBe("1 0 0 0 ");
    expect(run(main('int i; for (i = 1; i < 3; i++) { int a[2] = {i, i * 2}; printf("%d %d,", a[0], a[1]); }')).out).toBe("1 2,2 4,");
    expect(run(main('char n[2][6] = {"ab", "cd"}; printf("%s%s", n[0], n[1]);')).out).toBe("abcd");
    expect(run(main('printf("%d %d", strcmp("abc", "abc"), strcmp("abc", "abd") < 0); puts(""); puts("x");', "#include <string.h>")).out).toBe("0 1\nx\n");
    expect(run(main('char a[9] = "Dhaka"; printf("%s", strrev(a)); printf("%s", strupr(a));', "#include <string.h>")).out).toBe("akahDAKAHD");
  });

  it("runs the forms textbooks use", () => {
    for (const src of ['#include<stdio.h>\n#include<conio.h>\nvoid main()\n{\nprintf("ok");\ngetch();\n}', '#include<stdio.h>\nmain()\n{\nprintf("ok");\n}', '#include<stdio.h>\nint main(void){ printf("ok"); return 0; }']) expect(run(src)).toMatchObject({ ok: true, out: "ok" });
    expect(run('#include <stdio.h>\n#define PI 3.1416\n#define N 2 + 1\nint add(int, int);\nint sum(int a[], int);\nint main() { int x[2] = {4, 5}; printf("PI %.2f %d %d %d", PI, N * 2, add(1, 2), sum(x, 2)); return 0; }\nint add(int a, int b) { return a + b; }\nint sum(int a[], int n) { return a[0] + a[n - 1]; }').out).toBe("PI 3.14 4 3 9");
  });

});

describe("every C program in the course", () => {
  for (const ch of CHAPTERS) {
    for (const l of ch.lessons) {
      const codes = l.blocks.flatMap((b) => (b.t === "code" && b.lang === "c" ? [b] : []));
      const predicts = [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))].flatMap((q) => (q.kind === "predict" && q.lang === "c" ? [q] : []));
      const fences = l.blocks.flatMap((b) => ("md" in b && b.md ? [...b.md.matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1]) : [])).filter((c) => /\bmain\s*\(/.test(c));
      if (!codes.length && !predicts.length && !fences.length) continue;
      it(`${ch.slug}/${l.slug}`, () => {
        for (const c of codes) {
          const r = run(c.code, c.input);
          expect(`${c.caption}: ${r.ok ? "ok" : (r.error ?? "")}`).toBe(`${c.caption}: ${c.caption?.includes("ইচ্ছা করে") ? (r.error ?? "should fail") : "ok"}`);
        }
        for (const q of predicts) {
          const r = run(q.code);
          expect(r.error ?? "").toBe("");
          expect(tidy(r.out)).toBe(tidy(q.a));
        }
        for (const c of fences) expect(run(c, NUMBERS).error ?? "").toBe("");
      });
    }
    const written = ch.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "written" ? b.items.map((x) => x.a) : [])));
    const answers = [...written, ...(ch.cq ?? []).flatMap((q) => q.answers ?? []), ...(ch.short ?? []).map((s) => s.a)];
    const programs = answers.flatMap((a) => [...a.matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1])).filter((c) => /\bmain\s*\(/.test(c) && !/\bgoto\b/.test(c)); // the worker has no goto
    if (programs.length) it(`${ch.slug}: model answers`, () => programs.forEach((c) => expect(`${c}\n${run(c, NUMBERS).error ?? ""}`).toBe(`${c}\n`)));
  }
});

it.each(CHALLENGES.filter((c) => c.lang === "c").map((c) => [c.key, c] as const))("challenge %s: the solution passes, what the learner starts with runs and does not", (_, c) => {
  const passes = (code: string) => c.tests.map((t) => run(code, t.input)).every((r, i) => r.ok && sameOutput(r.out, c.tests[i].out));
  for (const t of c.tests) expect(run(c.solution, t.input), t.input).toMatchObject({ ok: true });
  expect(passes(c.solution)).toBe(true);
  expect(run(c.starter, c.tests[0].input).error).toBeUndefined();
  expect(passes(c.starter)).toBe(false);
});

it("the studio's sample programs", () => {
  const all = samplesOf("c");
  const got = Object.fromEntries(all.map((x) => [x.titleEn, run(codeOf(x), inputOf(x))]));
  for (const [title, r] of Object.entries(got)) expect(`${title}: ${r.error ?? "ok"}`).toBe(`${title}: ok`);
  const out = (t: string, input?: string) => (input === undefined ? got[t] : run(codeOf(all.find((x) => x.titleEn === t)!), input)).out;
  expect(out("GCD and LCM")).toBe("GCD = 12\nLCM = 144\n");
  expect(out("Largest and smallest")).toBe("Max = 60\nMin = 7\n");
  expect(out("Factorial")).toContain("10! = 3628800");
  expect(out("Factorial", "13")).toContain("6227020800");
  expect(out("Recursive factorial")).toContain("6! = 720");
  expect(out("Celsius to Fahrenheit", "-40")).toContain("-40.0 C = -40.0 F");
  expect(out("Leap year", "1900")).toContain("not a leap");
  expect(out("Seconds to hours, minutes and seconds", "86399")).toBe("23:59:59\n");
  expect(out("Triangle area from three sides")).toContain("6.00");
  expect(out("Triangle area from three sides", "1 2 9")).toContain("ত্রিভুজ হয় না");
  expect(out("Fibonacci series")).toBe("0 1 1 2 3 5 8 13 21 34 \n");
  expect(out("Prime or not", "1")).toContain("not prime");
  expect(out("Prime or not", "49")).toContain("not prime");
  expect(out("Sum of digits and the reverse")).toContain("Sum of digits = 19\nReverse = 2854");
  expect(out("Sort from small to large")).toBe("3 8 12 27 34 50 \n");
  expect(out("break and continue")).toBe("1 2 4 5 7 8 10 11 13 14 \n");
  expect(out("A program of several files")).toContain("24.00");
  expect(out("Count the vowels")).toContain("Vowels = 6");
  expect(out("Calculator with switch")).toContain("60.00");
  expect(out("Swap through pointers")).toContain("x = 9, y = 5");
});

it("the creative practice paper: its program prints the sum worked out in the answer", () => {
  const code = readFileSync("content/ict/cq/model-01.txt", "utf8").match(/```c\r?\n([\s\S]*?)```/)![1];
  expect(run(code, "4").out).toContain("Sum = 10");
});

/** Input for programs that read numbers and carry none of their own. */
const NUMBERS = "5 3 7 2 9 4 6 8 1 10";

describe("C of the model papers, the chapter checks and the practicals", () => {
  it.each(["cq-models/m1.txt", "cq-models/m2.txt", "cq-models/m3.txt", "cq-models/m4.txt", "cq-models/m5.txt", "cq-models/check.txt", "practical.txt"])("%s runs", (file) => {
    const codes = [...readFileSync(`content/ict/${file}`, "utf8").replace(/\r\n/g, "\n").matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1]);
    expect(codes.length).toBeGreaterThan(0);
    // Enough numbers for each of them, with a 0 for the one that reads until it.
    for (const code of codes) expect(run(code, "5 3 9 4 6 2 0"), code).toMatchObject({ ok: true });
  });
});
